<?php

namespace Tests\Feature\Leads;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class LeadsTest extends TestCase
{
    use RefreshDatabase;

    private Client $client;

    private Vehicle $vehicle;

    private Service $mecanique;

    private Service $insurance;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StatusSeeder::class);
        $this->client = $this->addClient('Ali');
        $this->vehicle = $this->addVehicle($this->client, '1234');
        $this->mecanique = Service::create(['name' => 'Mecanique', 'is_active' => true]);
        $this->insurance = Service::create(['name' => 'Insurance', 'is_active' => true]);
        $this->insurance->subServices()->create(['name' => 'Compulsory', 'is_active' => true]);
        $this->insurance->subServices()->create(['name' => 'Comprehensive', 'is_active' => true]);
    }

    private function asAdmin(): self
    {
        return $this->actingAs(Admin::factory()->create(), 'web');
    }

    private function getStatusId(string $type, string $name): int
    {
        return Status::query()->where('type', $type)->where('name', $name)->valueOrFail('status_id');
    }

    private function getSubServiceId(string $name): int
    {
        return $this->insurance->subServices()->where('name', $name)->valueOrFail('sub_service_id');
    }

    private function addClient(string $name): Client
    {
        return Client::create(['full_name' => $name, 'phone' => '96171123456', 'status_id' => $this->getStatusId('client', 'Active')]);
    }

    private function addVehicle(Client $client, string $plateNumber): Vehicle
    {
        return Vehicle::create(['client_id' => $client->client_id, 'plate_code' => 'B', 'plate_number' => $plateNumber]);
    }

    private function addReason(string $name, ?Service $service = null, bool $isActive = true): int
    {
        return LossReason::create(['name' => $name, 'service_id' => $service?->service_id, 'is_active' => $isActive])->loss_reason_id;
    }

    /**
     * What the form sends for a normal lead.
     *
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function getForm(array $overrides = []): array
    {
        return ['client_id' => $this->client->client_id, 'vehicle_id' => $this->vehicle->vehicle_id, 'service_id' => $this->mecanique->service_id, ...$overrides];
    }

    /**
     * Adds a lead through the endpoint. Call asAdmin() first.
     *
     * @param  array<string, mixed>  $overrides
     */
    private function addLead(array $overrides = []): Lead
    {
        return Lead::findOrFail($this->postJson('/api/leads', $this->getForm($overrides))->assertCreated()->json('data.lead_id'));
    }

    public function test_guests_are_refused(): void
    {
        $this->asAdmin();
        $url = '/api/leads/'.$this->addLead()->lead_id;
        $this->app['auth']->forgetGuards();
        $this->app['session']->flush();

        $this->getJson('/api/leads')->assertUnauthorized();
        $this->postJson('/api/leads', [])->assertUnauthorized();
        $this->getJson($url)->assertUnauthorized();
        $this->patchJson($url, [])->assertUnauthorized();
        $this->postJson("{$url}/convert")->assertUnauthorized();
        $this->deleteJson($url)->assertUnauthorized();
    }

    public function test_add_a_lead_with_the_default_status(): void
    {
        $id = $this->asAdmin()
            ->postJson('/api/leads', $this->getForm(['service_id' => $this->insurance->service_id, 'sub_service_id' => $this->getSubServiceId('Compulsory'), 'amount' => 250, 'due_date' => '2099-01-10', 'notes' => 'Call after 5 pm']))
            ->assertCreated()
            ->assertJsonPath('data.client.full_name', 'Ali')
            ->assertJsonPath('data.vehicle.plate_number', '1234')
            ->assertJsonPath('data.service.name', 'Insurance')
            ->assertJsonPath('data.sub_service.name', 'Compulsory')
            ->assertJsonPath('data.status.name', 'New')
            ->assertJsonPath('data.loss_reason', null)
            ->assertJsonPath('data.amount', '250.00')
            ->assertJsonPath('data.due_date', '2099-01-10')
            ->assertJsonPath('data.is_overdue', false)
            ->assertJsonPath('data.closed_at', null)
            ->assertJsonPath('data.deal_id', null)
            ->json('data.lead_id');

        $this->getJson("/api/leads/{$id}")->assertOk()->assertJsonPath('data.notes', 'Call after 5 pm');
        $this->getJson('/api/leads/999')->assertNotFound();
    }

    public function test_adding_is_validated(): void
    {
        $this->asAdmin();

        $this->postJson('/api/leads', [])->assertJsonValidationErrors(['client_id', 'service_id']);
        $this->postJson('/api/leads', [
            'client_id' => 999, 'vehicle_id' => 999, 'service_id' => 999, 'sub_service_id' => 999, 'loss_reason_id' => 999,
            // A status of clients, not of leads.
            'status_id' => $this->getStatusId('client', 'VIP'),
            'amount' => -1, 'due_date' => '10/01/2027',
        ])->assertJsonValidationErrors(['client_id', 'vehicle_id', 'service_id', 'sub_service_id', 'loss_reason_id', 'status_id', 'amount', 'due_date']);
        $this->postJson('/api/leads', $this->getForm(['amount' => 10.555]))->assertJsonValidationErrors(['amount']);
        $this->assertDatabaseCount('leads', 0);
    }

    public function test_blocked_and_archived_clients_get_no_leads(): void
    {
        $this->asAdmin();
        $open = $this->addLead();
        $lost = $this->addLead(['vehicle_id' => null, 'status_id' => $this->getStatusId('lead', 'Lost'), 'loss_reason_id' => $this->addReason('Too expensive')]);

        $this->client->update(['status_id' => $this->getStatusId('client', 'Blocked')]);
        $this->postJson('/api/leads', $this->getForm())->assertConflict()->assertJsonPath('message', '"Ali" is blocked, so a lead cannot be added.');
        $this->postJson("/api/leads/{$open->lead_id}/convert")->assertConflict()->assertJsonPath('message', '"Ali" is blocked, so the lead cannot be converted to a deal.');
        $this->patchJson("/api/leads/{$lost->lead_id}", ['status_id' => $this->getStatusId('lead', 'New')])->assertConflict()->assertJsonPath('message', '"Ali" is blocked, so the lead cannot be reopened.');
        // Closing the open one must stay possible.
        $this->patchJson("/api/leads/{$open->lead_id}", ['status_id' => $this->getStatusId('lead', 'Lost'), 'loss_reason_id' => $this->addReason('Blocked client')])->assertOk();

        $this->client->update(['status_id' => $this->getStatusId('client', 'Active'), 'archived_at' => now()]);
        $this->postJson('/api/leads', $this->getForm())->assertConflict()->assertJsonPath('message', '"Ali" is archived, so a lead cannot be added.');
        $this->assertDatabaseCount('deals', 0);
    }

    public function test_the_sub_service_is_required_when_the_service_has_some(): void
    {
        $this->asAdmin();
        $insurance = ['service_id' => $this->insurance->service_id];

        $this->postJson('/api/leads', $this->getForm($insurance))->assertConflict()->assertJsonPath('message', '"Insurance" has sub-services. Choose one of them.');
        $this->postJson('/api/leads', $this->getForm(['sub_service_id' => $this->getSubServiceId('Compulsory')]))->assertConflict()
            ->assertJsonPath('message', 'This sub-service does not belong to "Mecanique".');

        // Changing to a service without sub-services clears the old one, and the other way asks for one.
        $lead = $this->addLead([...$insurance, 'sub_service_id' => $this->getSubServiceId('Compulsory')]);
        $this->patchJson("/api/leads/{$lead->lead_id}", ['service_id' => $this->mecanique->service_id])->assertOk()->assertJsonPath('data.sub_service', null);
        $this->patchJson("/api/leads/{$lead->lead_id}", $insurance)->assertConflict();
        $this->assertSame($this->mecanique->service_id, $lead->refresh()->service_id);
    }

    public function test_inactive_services_cannot_be_chosen_but_old_leads_keep_them(): void
    {
        $this->asAdmin();
        $compulsory = ['service_id' => $this->insurance->service_id, 'sub_service_id' => $this->getSubServiceId('Compulsory')];
        $lead = $this->addLead($compulsory);
        $other = ['vehicle_id' => $this->addVehicle($this->client, '5678')->vehicle_id];

        $this->insurance->subServices()->update(['is_active' => false]);
        $this->postJson('/api/leads', $this->getForm([...$compulsory, ...$other]))->assertConflict()->assertJsonPath('message', '"Compulsory" is inactive, so it cannot be chosen for a lead.');
        $this->insurance->update(['is_active' => false]);
        $this->postJson('/api/leads', $this->getForm([...$compulsory, ...$other]))->assertConflict()->assertJsonPath('message', '"Insurance" is inactive, so it cannot be chosen for a lead.');

        // The old lead can still be edited, with the whole form sent again, and converted.
        $this->patchJson("/api/leads/{$lead->lead_id}", [...$compulsory, 'amount' => '90.50'])->assertOk()->assertJsonPath('data.amount', '90.50');
        $this->postJson("/api/leads/{$lead->lead_id}/convert")->assertOk();
    }

    public function test_the_vehicle_must_belong_to_the_client(): void
    {
        $this->asAdmin();
        $foreign = $this->addVehicle($this->addClient('Sara'), '9999')->vehicle_id;

        $this->postJson('/api/leads', $this->getForm(['vehicle_id' => $foreign]))->assertConflict()->assertJsonPath('message', 'This vehicle does not belong to "Ali".');
        $this->patchJson('/api/leads/'.$this->addLead()->lead_id, ['vehicle_id' => $foreign])->assertConflict();
    }

    public function test_a_vehicle_has_one_open_lead_per_service(): void
    {
        $this->asAdmin();
        $first = $this->addLead();
        $message = 'The vehicle B 1234 already has an open lead for "Mecanique". Continue with it, or close it first.';

        $this->postJson('/api/leads', $this->getForm())->assertConflict()->assertJsonPath('message', $message);

        // Another vehicle, another service, and each sub-service are other leads.
        $second = $this->addLead(['vehicle_id' => $this->addVehicle($this->client, '5678')->vehicle_id]);
        $this->addLead(['service_id' => $this->insurance->service_id, 'sub_service_id' => $this->getSubServiceId('Compulsory')]);
        $comprehensive = ['service_id' => $this->insurance->service_id, 'sub_service_id' => $this->getSubServiceId('Comprehensive')];
        $this->addLead($comprehensive);
        $this->postJson('/api/leads', $this->getForm($comprehensive))->assertConflict()
            ->assertJsonPath('message', 'The vehicle B 1234 already has an open lead for "Comprehensive". Continue with it, or close it first.');

        // Editing cannot make a second one either.
        $this->patchJson("/api/leads/{$second->lead_id}", ['vehicle_id' => $this->vehicle->vehicle_id])->assertConflict()->assertJsonPath('message', $message);

        // Next year: the first one is closed, so a new one is allowed. Then the lost one cannot be reopened.
        $this->patchJson("/api/leads/{$first->lead_id}", ['status_id' => $this->getStatusId('lead', 'Lost'), 'loss_reason_id' => $this->addReason('Too expensive')])->assertOk();
        $this->addLead();
        $this->patchJson("/api/leads/{$first->lead_id}", ['status_id' => $this->getStatusId('lead', 'New')])->assertConflict()->assertJsonPath('message', $message);
    }

    public function test_a_won_lead_does_not_block_the_next_one(): void
    {
        $this->asAdmin();
        $this->postJson('/api/leads/'.$this->addLead()->lead_id.'/convert')->assertOk();

        $this->addLead();
    }

    public function test_without_a_vehicle_the_client_has_one_open_lead_per_service(): void
    {
        $this->asAdmin();
        $this->addLead(['vehicle_id' => null]);

        $this->postJson('/api/leads', $this->getForm(['vehicle_id' => null]))->assertConflict()
            ->assertJsonPath('message', '"Ali" already has an open lead for "Mecanique" without a vehicle. Continue with it, or choose a vehicle.');
        $this->addLead(['vehicle_id' => null, 'client_id' => $this->addClient('Sara')->client_id]);
    }

    public function test_patch_changes_only_what_was_sent_and_null_clears(): void
    {
        $this->asAdmin();
        $url = '/api/leads/'.$this->addLead(['amount' => '100', 'due_date' => '2099-01-10', 'notes' => 'Text'])->lead_id;

        $this->patchJson($url, ['amount' => 120.5, 'status_id' => $this->getStatusId('lead', 'Contacted')])->assertOk()
            ->assertJsonPath('data.amount', '120.50')
            ->assertJsonPath('data.status.name', 'Contacted')
            ->assertJsonPath('data.due_date', '2099-01-10')
            ->assertJsonPath('data.notes', 'Text');
        $this->patchJson($url, ['amount' => null, 'due_date' => null, 'notes' => null, 'vehicle_id' => null])->assertOk()
            ->assertJsonPath('data.amount', null)->assertJsonPath('data.due_date', null)->assertJsonPath('data.notes', null)->assertJsonPath('data.vehicle', null);

        $this->patchJson($url, ['client_id' => $this->client->client_id, 'service_id' => null, 'status_id' => null])->assertJsonValidationErrors(['client_id', 'service_id', 'status_id']);
    }

    public function test_a_lost_lead_needs_a_fitting_reason_and_can_be_reopened(): void
    {
        $this->asAdmin();
        $url = '/api/leads/'.$this->addLead()->lead_id;
        $lost = ['status_id' => $this->getStatusId('lead', 'Lost')];
        $general = $this->addReason('Too expensive');

        $this->patchJson($url, $lost)->assertConflict()->assertJsonPath('message', 'Choose the reason why this lead was lost.');
        $this->patchJson($url, [...$lost, 'loss_reason_id' => $this->addReason('Bad cover', $this->insurance)])->assertConflict()
            ->assertJsonPath('message', 'The reason "Bad cover" is for another service. Choose another reason.');
        $this->patchJson($url, [...$lost, 'loss_reason_id' => $this->addReason('Old', isActive: false)])->assertConflict()
            ->assertJsonPath('message', 'The reason "Old" is inactive. Choose another reason.');
        $this->patchJson($url, ['loss_reason_id' => $general])->assertConflict()->assertJsonPath('message', 'Only a lost lead has a loss reason.');

        $this->freezeTime();
        $closedAt = now()->startOfSecond()->toJSON();
        $this->patchJson($url, [...$lost, 'loss_reason_id' => $general])->assertOk()
            ->assertJsonPath('data.loss_reason.name', 'Too expensive')
            ->assertJsonPath('data.closed_at', $closedAt);

        // Another reason later keeps the date. A lost lead cannot be converted before it is reopened.
        $this->travel(2)->days();
        $this->patchJson($url, ['loss_reason_id' => $this->addReason('Too slow', $this->mecanique)])->assertOk()->assertJsonPath('data.closed_at', $closedAt);
        $this->postJson("{$url}/convert")->assertConflict()->assertJsonPath('message', 'This lead is lost. Reopen it by giving it another status, then convert it.');

        $this->patchJson($url, ['status_id' => $this->getStatusId('lead', 'Contacted')])->assertOk()
            ->assertJsonPath('data.loss_reason', null)
            ->assertJsonPath('data.closed_at', null);
        $this->postJson("{$url}/convert")->assertOk();
    }

    public function test_converting_creates_the_deal_and_locks_the_lead(): void
    {
        $this->asAdmin();
        $lead = $this->addLead(['amount' => '250', 'due_date' => '2099-01-10', 'notes' => 'Text']);
        $url = "/api/leads/{$lead->lead_id}";
        $won = $this->getStatusId('lead', 'Won');

        // Won is never chosen by hand, also not for a new lead.
        $this->patchJson($url, ['status_id' => $won])->assertConflict()->assertJsonPath('message', 'A lead becomes "Won" only by converting it to a deal.');
        $this->postJson('/api/leads', $this->getForm(['vehicle_id' => null, 'status_id' => $won]))->assertConflict();

        $dealId = $this->postJson("{$url}/convert")->assertOk()->assertJsonPath('data.status.name', 'Won')->json('data.deal_id');
        $deal = Deal::with('status')->findOrFail($dealId);
        $this->assertSame([$lead->lead_id, '250.00', 'In Progress'], [$deal->lead_id, $deal->amount, $deal->status->name]);
        $this->assertNotNull($lead->refresh()->closed_at);

        $this->postJson("{$url}/convert")->assertConflict()->assertJsonPath('message', 'This lead was already converted to a deal.');
        $this->assertDatabaseCount('deals', 1);

        // Only the notes, also when the form sends the same other values again.
        $this->patchJson($url, ['amount' => '250.00', 'due_date' => '2099-01-10', 'status_id' => $won, 'service_id' => $this->mecanique->service_id, 'notes' => 'New'])->assertOk()->assertJsonPath('data.notes', 'New');
        foreach ([['amount' => 300], ['status_id' => $this->getStatusId('lead', 'New')], ['vehicle_id' => null], ['due_date' => null]] as $change) {
            $this->patchJson($url, $change)->assertConflict()->assertJsonPath('message', 'This lead was converted to a deal, so only its notes can be changed. Edit the deal instead.');
        }
    }

    public function test_delete_a_lead_only_without_a_deal_and_messages(): void
    {
        $this->asAdmin();
        $lead = $this->addLead();
        $url = "/api/leads/{$lead->lead_id}";
        $message = ['client_id' => $this->client->client_id, 'purpose' => 'welcome', 'phone' => '96171123456', 'body' => 'Hello'];
        // Sent from the client's page, not from this lead: it does not count.
        WhatsAppMessage::create($message);
        $sent = WhatsAppMessage::create([...$message, 'lead_id' => $lead->lead_id]);

        $this->deleteJson($url)->assertConflict()->assertJsonPath('message', '1 WhatsApp message was sent from this lead, so it cannot be deleted. Mark it as lost instead.');

        // Undone in WhatsApp: as if it was never sent.
        $sent->delete();
        $this->deleteJson($url)->assertNoContent();
        $this->assertModelMissing($lead);

        $won = $this->addLead();
        $this->postJson("/api/leads/{$won->lead_id}/convert")->assertOk();
        $this->deleteJson("/api/leads/{$won->lead_id}")->assertConflict()->assertJsonPath('message', 'This lead was converted to a deal, so it cannot be deleted.');
    }

    public function test_the_list_is_paginated_searched_and_filtered(): void
    {
        config(['pagination.per_page' => 2]);
        $this->asAdmin();
        $sara = $this->addClient('Sara');
        $sara->update(['phone' => '96170999888']);
        $first = $this->addLead();
        $this->addLead(['client_id' => $sara->client_id, 'vehicle_id' => $this->addVehicle($sara, '5678')->vehicle_id]);
        $third = $this->addLead(['service_id' => $this->insurance->service_id, 'sub_service_id' => $this->getSubServiceId('Compulsory'), 'status_id' => $this->getStatusId('lead', 'Contacted')]);

        $this->getJson('/api/leads')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 3)->assertJsonPath('data.0.lead_id', $third->lead_id);
        $this->getJson('/api/leads?page=2')->assertJsonPath('data.0.lead_id', $first->lead_id);
        foreach ([
            'search=sar' => 1, 'search=70999' => 1, 'search=5678' => 1, 'search=1234' => 2, 'search=nobody' => 0,
            "client_id={$sara->client_id}" => 1,
            "service_id={$this->mecanique->service_id}" => 2,
            // The search never cancels another filter.
            "service_id={$this->mecanique->service_id}&search=1234" => 1,
            'status_id='.$this->getStatusId('lead', 'Contacted') => 1,
            'search=&client_id=&service_id=&status_id=&overdue=' => 3,
        ] as $filter => $total) {
            $this->assertSame($total, $this->getJson("/api/leads?{$filter}")->assertOk()->json('meta.total'), $filter);
        }
        $this->getJson('/api/leads?client_id=x&service_id=x&status_id=x&overdue=x')->assertJsonValidationErrors(['client_id', 'service_id', 'status_id', 'overdue']);
    }

    public function test_the_list_shows_open_or_closed_leads(): void
    {
        $this->asAdmin();
        $open = $this->addLead();
        $lost = $this->addLead(['vehicle_id' => null, 'status_id' => $this->getStatusId('lead', 'Lost'), 'loss_reason_id' => $this->addReason('Too expensive')]);
        $won = $this->addLead(['vehicle_id' => $this->addVehicle($this->client, '5678')->vehicle_id]);
        $this->postJson("/api/leads/{$won->lead_id}/convert")->assertOk();

        $this->getJson('/api/leads?is_open=true')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.lead_id', $open->lead_id);
        $this->getJson('/api/leads?is_open=false')->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.lead_id', $won->lead_id)
            ->assertJsonPath('data.1.lead_id', $lost->lead_id);
        $this->getJson('/api/leads?is_open=')->assertJsonPath('meta.total', 3);
        $this->getJson('/api/leads?is_open=x')->assertJsonValidationErrors(['is_open']);
    }

    public function test_only_open_leads_after_their_due_date_are_overdue(): void
    {
        $this->asAdmin();
        $late = $this->addLead(['due_date' => today()->subDay()->format('Y-m-d')]);
        $this->addLead(['vehicle_id' => null, 'due_date' => today()->format('Y-m-d')]);
        $this->addLead(['service_id' => $this->insurance->service_id, 'sub_service_id' => $this->getSubServiceId('Compulsory')]);
        $this->addLead(['vehicle_id' => $this->addVehicle($this->client, '5678')->vehicle_id, 'due_date' => '2020-01-01', 'status_id' => $this->getStatusId('lead', 'Lost'), 'loss_reason_id' => $this->addReason('Too expensive')]);

        $this->getJson('/api/leads?overdue=true')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.lead_id', $late->lead_id)->assertJsonPath('data.0.is_overdue', true);
        $this->getJson('/api/leads?overdue=false')->assertJsonPath('meta.total', 4);
        // Nothing changes by itself.
        $this->assertSame('New', $late->refresh()->status->name);
    }

    public function test_the_list_does_not_run_more_queries_for_more_leads(): void
    {
        $this->asAdmin();
        $count = function (): int {
            DB::flushQueryLog();
            $this->getJson('/api/leads')->assertOk();

            return count(DB::getQueryLog());
        };
        DB::enableQueryLog();
        $this->addLead();
        $one = $count();
        foreach (range(1, 6) as $number) {
            $this->addLead(['vehicle_id' => $this->addVehicle($this->client, "700{$number}")->vehicle_id]);
        }

        $this->assertSame($one, $count());
    }
}
