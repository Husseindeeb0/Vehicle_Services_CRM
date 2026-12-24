<?php

namespace Tests\Feature\ServiceCatalog;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Models\SubService;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ServicesTest extends TestCase
{
    use RefreshDatabase;

    private function asAdmin(): self
    {
        return $this->actingAs(Admin::factory()->create(), 'web');
    }

    /**
     * @param  list<string>  $subServices
     */
    private function addService(string $name, array $subServices = [], bool $isActive = true): Service
    {
        $service = Service::create(['name' => $name, 'description' => 'Text', 'is_active' => $isActive]);
        foreach ($subServices as $subService) {
            $service->subServices()->create(['name' => $subService, 'is_active' => true]);
        }

        return $service;
    }

    private function getSubService(string $name): SubService
    {
        return SubService::query()->where('name', $name)->firstOrFail();
    }

    private function addLead(Service $service, ?SubService $subService = null): Lead
    {
        $this->seed(StatusSeeder::class);
        $client = Client::create([
            'full_name' => 'Ali',
            'phone' => '96171123456',
            'status_id' => Status::query()->where('type', 'client')->where('is_default', true)->value('status_id'),
        ]);

        return Lead::create([
            'client_id' => $client->client_id,
            'service_id' => $service->service_id,
            'sub_service_id' => $subService?->sub_service_id,
            'status_id' => Status::query()->where('type', 'lead')->where('is_default', true)->value('status_id'),
        ]);
    }

    public function test_guests_are_refused(): void
    {
        $id = $this->addService('Insurance')->service_id;

        $this->getJson('/api/services')->assertUnauthorized();
        $this->getJson("/api/services/{$id}")->assertUnauthorized();
        $this->getJson("/api/services/{$id}/sub-services")->assertUnauthorized();
        $this->postJson('/api/services', [])->assertUnauthorized();
        $this->patchJson("/api/services/{$id}", [])->assertUnauthorized();
        $this->deleteJson("/api/services/{$id}")->assertUnauthorized();
    }

    public function test_the_list_is_paginated_searched_and_filtered(): void
    {
        config(['pagination.per_page' => 2]);
        $this->addService('Transfer');
        $this->addService('Insurance', ['Compulsory', 'Comprehensive']);
        $this->addService('Inspection', isActive: false);
        $this->asAdmin();

        $this->getJson('/api/services')->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.name', 'Inspection')
            ->assertJsonPath('data.0.sub_services', [])
            ->assertJsonPath('data.1.sub_services.0.name', 'Compulsory');
        $this->getJson('/api/services?page=2')->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Transfer');
        $this->getJson('/api/services?search=ins&is_active=true')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.name', 'Insurance');
        $this->getJson('/api/services?is_active=false')->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.name', 'Inspection');
        $this->getJson('/api/services?is_active=&search=')->assertOk()->assertJsonPath('meta.total', 3);
        $this->getJson('/api/services?is_active=maybe&page=0')->assertJsonValidationErrors(['is_active', 'page']);
    }

    public function test_one_service_comes_with_all_its_sub_services(): void
    {
        $id = $this->addService('Insurance', ['Compulsory', 'Comprehensive'])->service_id;
        $this->getSubService('Comprehensive')->update(['is_active' => false]);

        $this->asAdmin()->getJson("/api/services/{$id}")->assertOk()
            ->assertJsonPath('data.name', 'Insurance')
            ->assertJsonPath('data.sub_services.0.name', 'Compulsory')
            ->assertJsonPath('data.sub_services.1.is_active', false);
        $this->getJson('/api/services/999')->assertNotFound();
    }

    public function test_the_sub_services_of_one_service_are_paginated_searched_and_filtered(): void
    {
        config(['pagination.per_page' => 2]);
        $url = "/api/services/{$this->addService('Insurance', ['Truck', 'Compulsory', 'Bus'])->service_id}/sub-services";
        // Another service's sub-services never appear.
        $this->addService('Licence', ['Renewal']);
        $this->getSubService('Bus')->update(['is_active' => false]);
        $this->asAdmin();

        $this->getJson($url)->assertOk()->assertJsonCount(2, 'data')->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.name', 'Bus')
            ->assertJsonPath('data.1.name', 'Compulsory');
        $this->getJson("{$url}?page=2")->assertJsonCount(1, 'data')->assertJsonPath('data.0.name', 'Truck');
        $this->getJson("{$url}?is_active=true&search=u")->assertJsonPath('meta.total', 2)->assertJsonPath('data.0.name', 'Compulsory');
        $this->getJson('/api/services/999/sub-services')->assertNotFound();
    }

    public function test_add_a_service_with_and_without_sub_services(): void
    {
        $this->asAdmin()
            ->postJson('/api/services', ['name' => 'Insurance', 'sub_services' => [['name' => 'Compulsory'], ['name' => 'Comprehensive', 'is_active' => false]]])
            ->assertCreated()
            ->assertJsonPath('data.is_active', true)
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.sub_services.0.is_active', true)
            ->assertJsonPath('data.sub_services.1.name', 'Comprehensive')
            ->assertJsonPath('data.sub_services.1.is_active', false);

        // The same sub-service name is free in another service.
        $this->postJson('/api/services', ['name' => 'Truck insurance', 'sub_services' => [['name' => 'Compulsory']]])->assertCreated();
        $this->postJson('/api/services', ['name' => 'Mecanique'])->assertCreated()->assertJsonPath('data.sub_services', []);
    }

    public function test_adding_is_validated(): void
    {
        $this->addService('Insurance');
        $this->asAdmin();

        $this->postJson('/api/services', ['name' => 'Insurance'])->assertJsonValidationErrors(['name']);
        $this->postJson('/api/services', ['name' => 'Other', 'sub_services' => [['name' => 'A'], ['name' => 'a'], ['name' => '']]])
            ->assertJsonValidationErrors(['sub_services.1.name', 'sub_services.2.name']);
        $this->assertDatabaseCount('services', 1);
    }

    public function test_patch_changes_only_what_was_sent_and_null_clears(): void
    {
        $service = $this->addService('Insurance', ['Compulsory']);
        $url = "/api/services/{$service->service_id}";
        $this->asAdmin();

        $this->patchJson($url, ['name' => 'Car insurance'])->assertOk()
            ->assertJsonPath('data.name', 'Car insurance')
            ->assertJsonPath('data.description', 'Text')
            ->assertJsonPath('data.sub_services.0.name', 'Compulsory');
        $this->patchJson($url, ['description' => null])->assertOk()->assertJsonPath('data.description', null);

        // Deactivating a service does not change its sub-services.
        $this->patchJson($url, ['is_active' => false])->assertOk()->assertJsonPath('data.is_active', false)->assertJsonPath('data.sub_services.0.is_active', true);

        $this->patchJson($url, ['name' => null, 'sub_services' => null])->assertJsonValidationErrors(['name', 'sub_services']);
        $this->patchJson('/api/services/999', ['name' => 'X'])->assertNotFound();
    }

    public function test_the_sent_list_replaces_the_sub_services(): void
    {
        $service = $this->addService('Insurance', ['Compulsory', 'Comprehensive', 'Old']);
        [$compulsory, $comprehensive, $old] = [$this->getSubService('Compulsory'), $this->getSubService('Comprehensive'), $this->getSubService('Old')];
        $comprehensive->update(['is_active' => false]);
        $url = "/api/services/{$service->service_id}";
        $this->asAdmin();

        // Two swap their names, one is left out, and a new one takes the name of the removed one.
        $this->patchJson($url, ['sub_services' => [
            ['sub_service_id' => $compulsory->sub_service_id, 'name' => 'Comprehensive'],
            ['sub_service_id' => $comprehensive->sub_service_id, 'name' => 'Compulsory'],
            ['name' => 'Old'],
        ]])->assertOk()->assertJsonCount(3, 'data.sub_services');

        $this->assertSame('Comprehensive', $compulsory->refresh()->name);
        $this->assertSame('Compulsory', $comprehensive->refresh()->name);
        // Not sent, so it stays inactive.
        $this->assertFalse($comprehensive->is_active);
        $this->assertModelMissing($old);

        $this->patchJson($url, ['sub_services' => []])->assertOk()->assertJsonPath('data.sub_services', []);
    }

    public function test_another_services_sub_service_is_refused(): void
    {
        $service = $this->addService('Insurance');
        $this->addService('Licence', ['Renewal']);

        $this->asAdmin()
            ->patchJson("/api/services/{$service->service_id}", ['sub_services' => [['sub_service_id' => $this->getSubService('Renewal')->sub_service_id, 'name' => 'Taken']]])
            ->assertJsonValidationErrors(['sub_services.0.sub_service_id']);
    }

    public function test_a_used_sub_service_cannot_be_removed(): void
    {
        $service = $this->addService('Insurance', ['Compulsory']);
        $subService = $this->getSubService('Compulsory');
        $this->addLead($service, $subService);
        $url = "/api/services/{$service->service_id}";
        $this->asAdmin();

        $this->patchJson($url, ['name' => 'Changed', 'sub_services' => []])
            ->assertConflict()
            ->assertJsonPath('message', '"Compulsory" is used by 1 lead, so it cannot be removed. You can deactivate it instead.');
        // Refused as a whole: the new name was not saved either.
        $this->assertSame('Insurance', $service->refresh()->name);

        $this->patchJson($url, ['sub_services' => [['sub_service_id' => $subService->sub_service_id, 'name' => 'Compulsory', 'is_active' => false]]])
            ->assertOk()
            ->assertJsonPath('data.sub_services.0.is_active', false);
    }

    public function test_delete_a_service_only_while_nothing_uses_it(): void
    {
        $unused = $this->addService('Unused', ['A', 'B']);
        $used = $this->addService('Insurance');
        $linked = $this->addService('Licence');
        $this->addLead($used);
        LossReason::create(['service_id' => $linked->service_id, 'name' => 'Too slow', 'is_active' => true]);
        $this->asAdmin();

        $this->deleteJson("/api/services/{$unused->service_id}")->assertNoContent();
        $this->assertModelMissing($unused);
        $this->assertDatabaseCount('sub_services', 0);

        $this->deleteJson("/api/services/{$used->service_id}")->assertConflict()
            ->assertJsonPath('message', '"Insurance" is used by 1 lead, so it cannot be deleted. You can deactivate it instead.');
        $this->deleteJson("/api/services/{$linked->service_id}")->assertConflict()
            ->assertJsonPath('message', '"Licence" is linked to 1 loss reason, so it cannot be deleted. Change or delete them first, or deactivate the service instead.');
        $this->assertModelExists($used);
        $this->assertModelExists($linked);
    }
}
