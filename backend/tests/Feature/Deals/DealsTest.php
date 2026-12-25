<?php

namespace Tests\Feature\Deals;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class DealsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StatusSeeder::class);
    }

    private function asAdmin(): self
    {
        return $this->actingAs(Admin::factory()->create(), 'web');
    }

    private function getStatusId(string $type, string $name): int
    {
        return Status::query()->where('type', $type)->where('name', $name)->valueOrFail('status_id');
    }

    private function addOpenLead(string $clientName, string $plateNumber, string $service = 'Insurance'): Lead
    {
        $client = Client::create(['full_name' => $clientName, 'phone' => "961{$plateNumber}", 'status_id' => $this->getStatusId('client', 'Active')]);

        return Lead::create([
            'client_id' => $client->client_id,
            'vehicle_id' => Vehicle::create(['client_id' => $client->client_id, 'plate_code' => 'B', 'plate_number' => $plateNumber])->vehicle_id,
            'service_id' => Service::firstOrCreate(['name' => $service], ['is_active' => true])->service_id,
            'status_id' => $this->getStatusId('lead', 'New'),
            'amount' => '250',
        ]);
    }

    /**
     * Converts a new lead through the endpoint, the only way to get a deal. Call asAdmin() first.
     */
    private function addDeal(string $clientName = 'Ali', string $plateNumber = '1234', string $service = 'Insurance'): Deal
    {
        $lead = $this->addOpenLead($clientName, $plateNumber, $service);

        return Deal::findOrFail($this->postJson("/api/leads/{$lead->lead_id}/convert")->assertOk()->json('data.deal_id'));
    }

    public function test_guests_are_refused(): void
    {
        $deal = Deal::create(['lead_id' => $this->addOpenLead('Ali', '1234')->lead_id, 'status_id' => $this->getStatusId('deal', 'In Progress')]);

        $this->getJson('/api/deals')->assertUnauthorized();
        $this->getJson("/api/deals/{$deal->deal_id}")->assertUnauthorized();
        $this->patchJson("/api/deals/{$deal->deal_id}", [])->assertUnauthorized();
    }

    public function test_a_deal_shows_the_details_of_its_lead(): void
    {
        $this->asAdmin();
        $deal = $this->addDeal();

        $this->getJson("/api/deals/{$deal->deal_id}")->assertOk()
            ->assertJsonPath('data.lead_id', $deal->lead_id)
            ->assertJsonPath('data.client.full_name', 'Ali')
            ->assertJsonPath('data.vehicle.plate_number', '1234')
            ->assertJsonPath('data.service.name', 'Insurance')
            ->assertJsonPath('data.sub_service', null)
            ->assertJsonPath('data.status.name', 'In Progress')
            ->assertJsonPath('data.amount', '250.00')
            ->assertJsonPath('data.is_invoice_sent', false)
            ->assertJsonPath('data.invoice_sent_at', null)
            ->assertJsonPath('data.expires_at', null)
            ->assertJsonPath('data.cancel_reason', null);
        $this->getJson('/api/deals/999')->assertNotFound();
    }

    public function test_deals_are_never_added_or_deleted_directly(): void
    {
        $this->asAdmin();
        $deal = $this->addDeal();

        $this->postJson('/api/deals', ['lead_id' => $deal->lead_id])->assertMethodNotAllowed();
        $this->deleteJson("/api/deals/{$deal->deal_id}")->assertMethodNotAllowed();
        $this->assertModelExists($deal);
    }

    public function test_patch_changes_only_what_was_sent_and_null_clears(): void
    {
        $this->asAdmin();
        $deal = $this->addDeal();
        $url = "/api/deals/{$deal->deal_id}";

        $this->patchJson($url, ['amount' => 230.5, 'expires_at' => '2099-01-10', 'notes' => 'Text'])->assertOk()
            ->assertJsonPath('data.amount', '230.50')->assertJsonPath('data.expires_at', '2099-01-10');
        $this->patchJson($url, ['status_id' => $this->getStatusId('deal', 'Completed')])->assertOk()
            ->assertJsonPath('data.status.name', 'Completed')
            ->assertJsonPath('data.amount', '230.50')
            ->assertJsonPath('data.expires_at', '2099-01-10')
            ->assertJsonPath('data.notes', 'Text');
        $this->patchJson($url, ['amount' => null, 'expires_at' => null, 'notes' => null])->assertOk()
            ->assertJsonPath('data.amount', null)->assertJsonPath('data.expires_at', null)->assertJsonPath('data.notes', null);

        // The deal's price is its own: the lead keeps what was first asked.
        $this->assertSame('250.00', $deal->lead()->first()->amount);
    }

    public function test_editing_is_validated(): void
    {
        $this->asAdmin();
        $url = "/api/deals/{$this->addDeal()->deal_id}";

        // "Won" is a status of leads, not of deals.
        $this->patchJson($url, ['status_id' => $this->getStatusId('lead', 'Won'), 'amount' => -1, 'expires_at' => '10/01/2028', 'is_invoice_sent' => 'maybe', 'cancel_reason' => str_repeat('a', 501)])
            ->assertJsonValidationErrors(['status_id', 'amount', 'expires_at', 'is_invoice_sent', 'cancel_reason']);
        $this->patchJson($url, ['status_id' => null, 'is_invoice_sent' => null])->assertJsonValidationErrors(['status_id', 'is_invoice_sent']);
    }

    public function test_ticking_the_invoice_saves_its_date_and_unticking_clears_it(): void
    {
        $this->asAdmin();
        $url = "/api/deals/{$this->addDeal()->deal_id}";
        $this->freezeTime();
        $sentAt = now()->startOfSecond()->toJSON();

        $this->patchJson($url, ['is_invoice_sent' => true])->assertOk()->assertJsonPath('data.is_invoice_sent', true)->assertJsonPath('data.invoice_sent_at', $sentAt);

        // Another edit, or the same tick sent again, keeps the first date. A date from the client is ignored.
        $this->travel(2)->days();
        $this->patchJson($url, ['notes' => 'Text'])->assertOk()->assertJsonPath('data.invoice_sent_at', $sentAt);
        $this->patchJson($url, ['is_invoice_sent' => true, 'invoice_sent_at' => '2020-01-01'])->assertOk()->assertJsonPath('data.invoice_sent_at', $sentAt);

        $this->patchJson($url, ['is_invoice_sent' => false])->assertOk()->assertJsonPath('data.is_invoice_sent', false)->assertJsonPath('data.invoice_sent_at', null);
    }

    public function test_cancelling_needs_a_reason_and_the_lead_stays_won(): void
    {
        $this->asAdmin();
        $deal = $this->addDeal();
        $url = "/api/deals/{$deal->deal_id}";
        $cancelled = ['status_id' => $this->getStatusId('deal', 'Cancelled')];

        $this->patchJson($url, $cancelled)->assertConflict()->assertJsonPath('message', 'Write the reason why this deal was cancelled.');
        $this->patchJson($url, [...$cancelled, 'cancel_reason' => '   '])->assertConflict();
        $this->patchJson($url, ['cancel_reason' => 'Refused'])->assertConflict()->assertJsonPath('message', 'Only a cancelled deal has a cancel reason.');
        $this->assertSame('In Progress', $deal->refresh()->status->name);

        $this->patchJson($url, [...$cancelled, 'cancel_reason' => 'The papers were refused'])->assertOk()
            ->assertJsonPath('data.status.system_key', 'cancelled')
            ->assertJsonPath('data.cancel_reason', 'The papers were refused');
        $this->assertSame('Won', $deal->lead()->first()->status->name);

        // The reason can be corrected, but not removed.
        $this->patchJson($url, ['cancel_reason' => 'The papers were missing'])->assertOk()->assertJsonPath('data.cancel_reason', 'The papers were missing');
        $this->patchJson($url, ['cancel_reason' => null])->assertConflict();

        // Another status clears it, also when the form still sends the old reason.
        $this->patchJson($url, ['status_id' => $this->getStatusId('deal', 'In Progress'), 'cancel_reason' => 'The papers were missing'])->assertOk()
            ->assertJsonPath('data.cancel_reason', null);
    }

    public function test_an_expired_deal_cannot_be_cancelled_but_any_other_change_is_allowed(): void
    {
        $this->asAdmin();
        $deal = $this->addDeal();
        $url = "/api/deals/{$deal->deal_id}";
        $cancel = ['status_id' => $this->getStatusId('deal', 'Cancelled'), 'cancel_reason' => 'Sold the car'];
        $yesterday = today()->subDay()->toDateString();

        $this->patchJson($url, ['expires_at' => $yesterday])->assertOk();
        $this->patchJson($url, $cancel)->assertConflict()
            ->assertJsonPath('message', 'This deal has expired, so it cannot be cancelled. If the expiry date is wrong, correct it first.');
        $this->assertSame('In Progress', $deal->refresh()->status->name);
        // The client may pay after the end of the service.
        $this->patchJson($url, ['status_id' => $this->getStatusId('deal', 'Completed')])->assertOk();

        // With a corrected date it is not expired: the last day still counts.
        $this->patchJson($url, [...$cancel, 'expires_at' => today()->toDateString()])->assertOk()->assertJsonPath('data.status.name', 'Cancelled');

        // One that was already cancelled can still be edited after its day, and opened again if that was a mistake.
        $this->patchJson($url, ['expires_at' => $yesterday, 'notes' => 'Text'])->assertOk();
        $this->patchJson($url, ['cancel_reason' => 'Sold the old car'])->assertOk();
        $this->patchJson($url, ['status_id' => $this->getStatusId('deal', 'Completed')])->assertOk()->assertJsonPath('data.cancel_reason', null);
    }

    public function test_the_list_is_paginated_searched_and_filtered(): void
    {
        config(['pagination.per_page' => 2]);
        $this->asAdmin();
        $first = $this->addDeal('Ali', '1234');
        $second = $this->addDeal('Sara', '5678');
        $third = $this->addDeal('Omar', '9012', 'Mecanique');
        $second->update(['invoice_sent_at' => now(), 'status_id' => $this->getStatusId('deal', 'Completed')]);

        $this->getJson('/api/deals')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 3)->assertJsonPath('data.0.deal_id', $third->deal_id);
        $this->getJson('/api/deals?page=2')->assertJsonPath('data.0.deal_id', $first->deal_id);

        $insurance = Service::query()->where('name', 'Insurance')->valueOrFail('service_id');
        foreach ([
            'search=sar' => [$second], 'search=1234' => [$first], 'search=9619012' => [$third], 'search=nobody' => [],
            "service_id={$insurance}" => [$second, $first],
            // The search never cancels another filter.
            "service_id={$insurance}&search=omar" => [],
            'client_id='.$first->lead()->first()->client_id => [$first],
            'status_id='.$this->getStatusId('deal', 'Completed') => [$second],
            'is_invoice_sent=true' => [$second],
            'is_invoice_sent=false' => [$third, $first],
        ] as $filter => $expected) {
            $ids = $this->getJson("/api/deals?{$filter}")->assertOk()->json('data.*.deal_id');
            $this->assertSame(array_map(fn (Deal $deal) => $deal->deal_id, $expected), $ids, $filter);
        }
        $this->getJson('/api/deals?search=&client_id=&service_id=&status_id=&is_invoice_sent=')->assertOk()->assertJsonPath('meta.total', 3);
        $this->getJson('/api/deals?client_id=x&service_id=x&status_id=x&is_invoice_sent=x')->assertJsonValidationErrors(['client_id', 'service_id', 'status_id', 'is_invoice_sent']);
    }

    public function test_the_list_does_not_run_more_queries_for_more_deals(): void
    {
        $this->asAdmin();
        $count = function (): int {
            DB::flushQueryLog();
            $this->getJson('/api/deals')->assertOk();

            return count(DB::getQueryLog());
        };
        DB::enableQueryLog();
        $this->addDeal();
        $one = $count();
        foreach (range(1, 5) as $number) {
            $this->addDeal("Client {$number}", "700{$number}");
        }

        $this->assertSame($one, $count());
    }
}
