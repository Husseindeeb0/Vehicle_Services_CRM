<?php

namespace Tests\Feature\Statuses;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StatusesTest extends TestCase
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

    private function getStatus(string $type, string $name): Status
    {
        return Status::query()->where('type', $type)->where('name', $name)->firstOrFail();
    }

    private function addClient(string $name, string $status = 'Active'): Client
    {
        return Client::create([
            'full_name' => $name,
            'phone' => '96171123456',
            'status_id' => $this->getStatus('client', $status)->status_id,
        ]);
    }

    private function addLead(string $clientName, string $status): Lead
    {
        $client = $this->addClient($clientName);
        $vehicle = Vehicle::create(['client_id' => $client->client_id, 'plate_code' => 'B', 'plate_number' => (string) (1000 + $client->client_id)]);

        return Lead::create([
            'client_id' => $client->client_id,
            'vehicle_id' => $vehicle->vehicle_id,
            'service_id' => Service::firstOrCreate(['name' => 'Insurance'])->service_id,
            'status_id' => $this->getStatus('lead', $status)->status_id,
        ]);
    }

    public function test_guests_are_refused(): void
    {
        $id = $this->getStatus('lead', 'New')->status_id;

        $this->getJson('/api/statuses')->assertUnauthorized();
        $this->getJson("/api/statuses/{$id}/records")->assertUnauthorized();
        $this->postJson('/api/statuses', [])->assertUnauthorized();
        $this->patchJson("/api/statuses/{$id}", [])->assertUnauthorized();
        $this->deleteJson("/api/statuses/{$id}")->assertUnauthorized();
    }

    public function test_the_seeder_adds_each_status_once_and_respects_the_admins_changes(): void
    {
        $this->assertSame(12, Status::count());
        $this->assertSame(['Active', 'New', 'In Progress'], Status::query()->where('is_default', true)->orderByRaw("case type when 'client' then 1 when 'lead' then 2 else 3 end")->pluck('name')->all());

        $this->getStatus('lead', 'Lost')->update(['name' => 'Refused']);
        $this->getStatus('lead', 'Contacted')->delete();
        $this->seed(StatusSeeder::class);

        $this->assertSame(11, Status::count());
        $this->assertDatabaseMissing('statuses', ['name' => 'Contacted']);
    }

    public function test_the_list_can_be_filtered_by_type(): void
    {
        $this->asAdmin();

        $this->getJson('/api/statuses')->assertOk()->assertJsonCount(12, 'data');
        $this->getJson('/api/statuses?type=deal')->assertJsonCount(3, 'data')->assertJsonPath('data.0.system_key', 'cancelled');
        $this->getJson('/api/statuses?type=car')->assertJsonValidationErrors(['type']);
    }

    public function test_add_a_status(): void
    {
        $this->asAdmin()
            ->postJson('/api/statuses', ['type' => 'lead', 'name' => 'On hold', 'color' => '#a1B2c3', 'system_key' => 'won'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'On hold')
            ->assertJsonPath('data.is_default', false)
            // The key cannot be set from outside.
            ->assertJsonPath('data.system_key', null);

        // The same name is free for another type, and taken in its own.
        $this->postJson('/api/statuses', ['type' => 'deal', 'name' => 'On hold'])->assertCreated()->assertJsonPath('data.color', null);
        $this->postJson('/api/statuses', ['type' => 'lead', 'name' => 'On hold'])->assertJsonValidationErrors(['name']);
        $this->postJson('/api/statuses', ['type' => 'car', 'color' => 'red'])->assertJsonValidationErrors(['type', 'name', 'color']);
    }

    public function test_a_type_always_has_one_default(): void
    {
        $lead = $this->addLead('Ali', 'New');
        $this->asAdmin();

        $this->postJson('/api/statuses', ['type' => 'lead', 'name' => 'Fresh', 'is_default' => true])->assertCreated();
        $this->assertSame(['Fresh'], Status::query()->where('type', 'lead')->where('is_default', true)->pluck('name')->all());

        $contacted = $this->getStatus('lead', 'Contacted');
        $this->patchJson("/api/statuses/{$contacted->status_id}", ['is_default' => true])->assertOk()->assertJsonPath('data.is_default', true);
        $this->assertSame(['Contacted'], Status::query()->where('type', 'lead')->where('is_default', true)->pluck('name')->all());

        // Again on the same one: it stays the default.
        $this->patchJson("/api/statuses/{$contacted->status_id}", ['is_default' => true])->assertOk();
        $this->assertTrue($contacted->refresh()->is_default);
        $this->patchJson("/api/statuses/{$contacted->status_id}", ['is_default' => false])->assertJsonValidationErrors(['is_default']);

        // Other types and existing records are untouched.
        $this->assertTrue($this->getStatus('client', 'Active')->is_default);
        $this->assertSame('New', $lead->refresh()->status->name);
    }

    public function test_patch_changes_only_what_was_sent_and_null_clears(): void
    {
        $status = $this->getStatus('client', 'VIP');
        $url = "/api/statuses/{$status->status_id}";
        $this->asAdmin();

        $this->patchJson($url, ['name' => 'Gold'])->assertOk()->assertJsonPath('data.name', 'Gold')->assertJsonPath('data.color', '#F59E0B');
        $this->patchJson($url, ['color' => null])->assertOk()->assertJsonPath('data.color', null)->assertJsonPath('data.name', 'Gold');
        $this->patchJson($url, ['name' => 'Gold'])->assertOk();
        $this->patchJson($url, ['name' => 'Active'])->assertJsonValidationErrors(['name']);
        $this->patchJson($url, ['name' => null, 'type' => 'lead'])->assertJsonValidationErrors(['name', 'type']);
        $this->patchJson('/api/statuses/999', ['name' => 'X'])->assertNotFound();
    }

    public function test_a_system_status_can_only_be_renamed_and_recolored(): void
    {
        $lost = $this->getStatus('lead', 'Lost');
        $url = "/api/statuses/{$lost->status_id}";
        $this->asAdmin();

        $this->patchJson($url, ['name' => 'Refused', 'color' => '#000000'])->assertOk()->assertJsonPath('data.system_key', 'lost');
        $this->patchJson($url, ['is_default' => true])->assertConflict()->assertJsonPath('message', '"Refused" is a system status, so it cannot be the default.');
        $this->deleteJson($url)->assertConflict()->assertJsonPath('message', '"Refused" is a system status, so it cannot be deleted. You can rename it instead.');
        $this->assertModelExists($lost);
    }

    public function test_the_default_cannot_be_deleted(): void
    {
        $new = $this->getStatus('lead', 'New');

        $this->asAdmin()->deleteJson("/api/statuses/{$new->status_id}")
            ->assertConflict()
            ->assertJsonPath('message', '"New" is the default status for new leads. Make another status the default first.');
    }

    public function test_an_unused_status_is_deleted_directly(): void
    {
        $status = $this->getStatus('client', 'VIP');

        $this->asAdmin()->deleteJson("/api/statuses/{$status->status_id}")->assertNoContent();

        $this->assertModelMissing($status);
    }

    public function test_deleting_a_used_status_moves_its_records(): void
    {
        [$ali, $sara, $omar] = [$this->addLead('Ali', 'Negotiating'), $this->addLead('Sara', 'Negotiating'), $this->addLead('Omar', 'Negotiating')];
        $negotiating = $this->getStatus('lead', 'Negotiating');
        $contacted = $this->getStatus('lead', 'Contacted');
        $new = $this->getStatus('lead', 'New');
        $url = "/api/statuses/{$negotiating->status_id}";
        $change = ['record_id' => $ali->lead_id, 'status_id' => $contacted->status_id];
        $this->asAdmin();

        // Two leads have no new status: nothing changes, not even Ali's.
        $this->deleteJson($url)->assertConflict()->assertJsonPath('message', '"Negotiating" cannot be deleted yet: 3 leads still without a new status.');
        $this->deleteJson($url, ['changes' => [$change]])->assertConflict();
        $this->assertSame('Negotiating', $ali->refresh()->status->name);

        $this->deleteJson($url, ['changes' => [$change], 'replacement_status_id' => $new->status_id])->assertNoContent();

        $this->assertModelMissing($negotiating);
        $this->assertSame('Contacted', $ali->refresh()->status->name);
        $this->assertSame('New', $sara->refresh()->status->name);
        $this->assertSame('New', $omar->refresh()->status->name);
    }

    public function test_replacements_must_fit(): void
    {
        $lead = $this->addLead('Ali', 'Negotiating');
        $other = $this->addLead('Sara', 'New');
        $negotiating = $this->getStatus('lead', 'Negotiating');
        $new = $this->getStatus('lead', 'New');
        $url = "/api/statuses/{$negotiating->status_id}";
        $this->asAdmin();

        // A system status, a status of another type, and the deleted status itself.
        foreach ([$this->getStatus('lead', 'Lost'), $this->getStatus('deal', 'Completed'), $negotiating] as $wrong) {
            $this->deleteJson($url, ['replacement_status_id' => $wrong->status_id])->assertJsonValidationErrors(['replacement_status_id']);
            $this->deleteJson($url, ['changes' => [['record_id' => $lead->lead_id, 'status_id' => $wrong->status_id]]])->assertJsonValidationErrors(['changes.0.status_id']);
        }

        // A lead that does not have the deleted status is never changed.
        $this->deleteJson($url, ['changes' => [['record_id' => $other->lead_id, 'status_id' => $this->getStatus('lead', 'Contacted')->status_id]], 'replacement_status_id' => $new->status_id])->assertConflict();
        $this->assertSame('New', $other->refresh()->status->name);
        $this->assertModelExists($negotiating);
    }

    public function test_the_records_of_a_status_are_listed_for_each_type(): void
    {
        config(['pagination.per_page' => 2]);
        $leads = array_map(fn (string $name) => $this->addLead($name, 'Contacted'), ['Ali', 'Sara', 'Alia']);
        $deal = Deal::create(['lead_id' => $leads[0]->lead_id, 'status_id' => $this->getStatus('deal', 'Completed')->status_id]);
        $this->asAdmin();

        $leadsUrl = "/api/statuses/{$this->getStatus('lead', 'Contacted')->status_id}/records";
        $this->getJson($leadsUrl)->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 3)->assertJsonPath('data.0', [
            'record_id' => $leads[2]->lead_id,
            'client_name' => 'Alia',
            'service_name' => 'Insurance',
            'plate_number' => 'B '.(1000 + $leads[2]->client_id),
        ]);
        $this->getJson($leadsUrl.'?search=sar')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.client_name', 'Sara');

        $dealsUrl = "/api/statuses/{$this->getStatus('deal', 'Completed')->status_id}/records";
        $this->getJson($dealsUrl.'?search=ali')->assertJsonPath('data.0.record_id', $deal->deal_id)->assertJsonPath('data.0.service_name', 'Insurance');
        $this->getJson($dealsUrl.'?search=sara')->assertJsonPath('meta.total', 0);

        $clientsUrl = "/api/statuses/{$this->getStatus('client', 'Active')->status_id}/records";
        $this->getJson($clientsUrl.'?search=ali')->assertJsonPath('meta.total', 2)->assertJsonPath('data.0.service_name', null)->assertJsonPath('data.0.plate_number', null);
    }

    public function test_client_and_deal_statuses_can_be_deleted_with_their_records(): void
    {
        $client = $this->addClient('Ali', 'VIP');
        $deal = Deal::create(['lead_id' => $this->addLead('Sara', 'New')->lead_id, 'status_id' => $this->getStatus('deal', 'Completed')->status_id]);
        $this->asAdmin();

        $this->deleteJson("/api/statuses/{$this->getStatus('client', 'VIP')->status_id}", ['replacement_status_id' => $this->getStatus('client', 'Active')->status_id])->assertNoContent();
        $this->deleteJson("/api/statuses/{$this->getStatus('deal', 'Completed')->status_id}", ['replacement_status_id' => $this->getStatus('deal', 'In Progress')->status_id])->assertNoContent();

        $this->assertSame('Active', $client->refresh()->status->name);
        $this->assertSame('In Progress', $deal->refresh()->status->name);
    }
}
