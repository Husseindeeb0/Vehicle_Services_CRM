<?php

namespace Tests\Feature\LossReasons;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\LossReasonSeeder;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class LossReasonsTest extends TestCase
{
    use RefreshDatabase;

    private Service $insurance;

    private Service $licence;

    protected function setUp(): void
    {
        parent::setUp();
        $this->insurance = Service::create(['name' => 'Insurance']);
        $this->licence = Service::create(['name' => 'Licence']);
    }

    private function asAdmin(): self
    {
        return $this->actingAs(Admin::factory()->create(), 'web');
    }

    private function addReason(string $name, ?Service $service = null, bool $isActive = true): LossReason
    {
        return LossReason::create(['name' => $name, 'service_id' => $service?->service_id, 'is_active' => $isActive]);
    }

    private function addLostLead(LossReason $reason): Lead
    {
        $this->seed(StatusSeeder::class);
        $client = Client::create([
            'full_name' => 'Ali',
            'phone' => '96171123456',
            'status_id' => Status::query()->where('type', 'client')->where('is_default', true)->value('status_id'),
        ]);

        return Lead::create([
            'client_id' => $client->client_id,
            'service_id' => $this->insurance->service_id,
            'status_id' => Status::query()->where('type', 'lead')->where('system_key', 'lost')->value('status_id'),
            'loss_reason_id' => $reason->loss_reason_id,
        ]);
    }

    public function test_guests_are_refused(): void
    {
        $id = $this->addReason('Too expensive')->loss_reason_id;

        $this->getJson('/api/loss-reasons')->assertUnauthorized();
        $this->postJson('/api/loss-reasons', [])->assertUnauthorized();
        $this->patchJson("/api/loss-reasons/{$id}", [])->assertUnauthorized();
        $this->deleteJson("/api/loss-reasons/{$id}")->assertUnauthorized();
    }

    public function test_the_list_is_paginated_searched_and_filtered(): void
    {
        config(['pagination.per_page' => 2]);
        $this->addReason('Too expensive');
        $this->addReason('Chose another company', $this->insurance);
        $this->addReason('Old rule', $this->insurance, isActive: false);
        $this->addReason('Failed the exam', $this->licence);
        $this->asAdmin();

        $this->getJson('/api/loss-reasons')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 4)
            ->assertJsonPath('data.0.name', 'Chose another company')
            ->assertJsonPath('data.0.service_name', 'Insurance');
        $this->getJson('/api/loss-reasons?page=2')->assertJsonPath('data.1.name', 'Too expensive')->assertJsonPath('data.1.service_name', null);
        $this->getJson('/api/loss-reasons?search=expen')->assertJsonPath('meta.total', 1);

        $this->getJson('/api/loss-reasons?service_id=&is_active=&search=')->assertOk()->assertJsonPath('meta.total', 4);
        $this->getJson('/api/loss-reasons?service_id=x&is_active=maybe&page=0')->assertJsonValidationErrors(['service_id', 'is_active', 'page']);
    }

    public function test_a_lost_lead_gets_the_active_reasons_of_its_service_and_the_general_ones(): void
    {
        $this->addReason('Too expensive');
        $this->addReason('General but old', isActive: false);
        $this->addReason('Chose another company', $this->insurance);
        $this->addReason('Old rule', $this->insurance, isActive: false);
        $this->addReason('Failed the exam', $this->licence);

        $names = $this->asAdmin()->getJson("/api/loss-reasons?service_id={$this->insurance->service_id}&is_active=true")->assertOk()->json('data.*.name');

        $this->assertSame(['Chose another company', 'Too expensive'], $names);
    }

    public function test_add_a_reason_for_one_service_or_for_all(): void
    {
        $this->asAdmin();

        $this->postJson('/api/loss-reasons', ['name' => 'Too expensive'])->assertCreated()
            ->assertJsonPath('data.service_id', null)
            ->assertJsonPath('data.is_active', true);
        $this->postJson('/api/loss-reasons', ['name' => 'Failed the exam', 'service_id' => $this->licence->service_id, 'is_active' => false])->assertCreated()
            ->assertJsonPath('data.service_name', 'Licence')
            ->assertJsonPath('data.is_active', false);

        $this->postJson('/api/loss-reasons', ['name' => '', 'service_id' => 999, 'is_active' => 'maybe'])
            ->assertJsonValidationErrors(['name', 'service_id', 'is_active']);
        $this->assertDatabaseCount('loss_reasons', 2);
    }

    public function test_a_name_never_shows_twice_for_the_same_service(): void
    {
        $this->addReason('Too expensive');
        $this->addReason('Too slow', $this->insurance, isActive: false);
        $this->asAdmin();

        // General again, or for one service while the general one already shows there.
        $this->postJson('/api/loss-reasons', ['name' => 'Too expensive'])->assertConflict()
            ->assertJsonPath('message', 'The reason "Too expensive" already exists for all services.');
        $this->postJson('/api/loss-reasons', ['name' => 'Too expensive', 'service_id' => $this->licence->service_id])->assertConflict();

        // The same service, or general while one service already has it.
        $message = 'The reason "Too slow" already exists for the service "Insurance". It is inactive: you can activate it again.';
        $this->postJson('/api/loss-reasons', ['name' => 'Too slow', 'service_id' => $this->insurance->service_id])->assertConflict()->assertJsonPath('message', $message);
        $this->postJson('/api/loss-reasons', ['name' => 'Too slow'])->assertConflict()->assertJsonPath('message', $message);

        // Another service can have the same name, but then cannot be changed to the first one.
        $id = $this->postJson('/api/loss-reasons', ['name' => 'Too slow', 'service_id' => $this->licence->service_id])->assertCreated()->json('data.loss_reason_id');
        $this->patchJson("/api/loss-reasons/{$id}", ['service_id' => $this->insurance->service_id])->assertConflict()->assertJsonPath('message', $message);
        $this->patchJson("/api/loss-reasons/{$id}", ['name' => 'Too expensive'])->assertConflict();
        $this->patchJson("/api/loss-reasons/{$id}", ['name' => 'Too slow'])->assertOk();
    }

    public function test_patch_changes_only_what_was_sent_and_null_means_all_services(): void
    {
        $reason = $this->addReason('Too slow', $this->insurance);
        $url = "/api/loss-reasons/{$reason->loss_reason_id}";
        $this->asAdmin();

        $this->patchJson($url, ['name' => 'Took too long'])->assertOk()
            ->assertJsonPath('data.name', 'Took too long')
            ->assertJsonPath('data.service_name', 'Insurance')
            ->assertJsonPath('data.is_active', true);
        $this->patchJson($url, ['service_id' => $this->licence->service_id])->assertOk()->assertJsonPath('data.service_name', 'Licence');
        $this->patchJson($url, ['service_id' => null])->assertOk()->assertJsonPath('data.service_id', null)->assertJsonPath('data.service_name', null);
        $this->patchJson($url, ['is_active' => false])->assertOk()->assertJsonPath('data.is_active', false)->assertJsonPath('data.name', 'Took too long');

        $this->patchJson($url, ['name' => null, 'is_active' => null, 'service_id' => 999])->assertJsonValidationErrors(['name', 'is_active', 'service_id']);
        $this->patchJson('/api/loss-reasons/999', ['name' => 'X'])->assertNotFound();
    }

    public function test_the_service_of_a_used_reason_cannot_change(): void
    {
        $reason = $this->addReason('Too slow', $this->insurance);
        $this->addLostLead($reason);
        $url = "/api/loss-reasons/{$reason->loss_reason_id}";
        $this->asAdmin();

        $this->patchJson($url, ['name' => 'Changed', 'service_id' => $this->licence->service_id])->assertConflict()
            ->assertJsonPath('message', '"Too slow" is used by 1 lead, so its service cannot be changed. Add a new reason instead.');
        $this->assertSame('Too slow', $reason->refresh()->name);

        // The form can send the same service again, and renaming and deactivating are always allowed.
        $this->patchJson($url, ['name' => 'Took too long', 'service_id' => $this->insurance->service_id, 'is_active' => false])->assertOk()
            ->assertJsonPath('data.name', 'Took too long')
            ->assertJsonPath('data.is_active', false);
    }

    public function test_delete_a_reason_only_while_no_lead_uses_it(): void
    {
        $unused = $this->addReason('Typo');
        $used = $this->addReason('Too expensive');
        $lead = $this->addLostLead($used);
        $this->asAdmin();

        $this->deleteJson("/api/loss-reasons/{$unused->loss_reason_id}")->assertNoContent();
        $this->assertModelMissing($unused);

        $this->deleteJson("/api/loss-reasons/{$used->loss_reason_id}")->assertConflict()
            ->assertJsonPath('message', '"Too expensive" is used by 1 lead, so it cannot be deleted. You can deactivate it instead.');
        $this->assertSame($used->loss_reason_id, $lead->refresh()->loss_reason_id);
    }

    public function test_the_seeder_only_fills_an_empty_list(): void
    {
        $this->seed(LossReasonSeeder::class);
        $this->assertSame(6, LossReason::query()->whereNull('service_id')->where('is_active', true)->count());

        // The admin's changes stay when it runs again.
        LossReason::query()->where('name', 'Too expensive')->update(['name' => 'Price']);
        LossReason::query()->where('name', 'Sold the vehicle')->delete();
        $this->seed(LossReasonSeeder::class);
        $this->assertSame(5, LossReason::count());
        $this->assertDatabaseMissing('loss_reasons', ['name' => 'Too expensive']);
    }
}
