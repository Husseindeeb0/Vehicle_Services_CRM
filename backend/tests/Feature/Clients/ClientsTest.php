<?php

namespace Tests\Feature\Clients;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Leads\Models\Lead;
use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Services\AdminNotificationService;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ClientsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(StatusSeeder::class);
        $this->actingAs(Admin::factory()->create(), 'web');
    }

    private function getStatusId(string $type): int
    {
        return Status::query()->where('type', $type)->where('is_default', true)->valueOrFail('status_id');
    }

    private function addClient(array $values = []): Client
    {
        return Client::create(['full_name' => 'Ali', 'phone' => '96171123456', 'status_id' => $this->getStatusId('client'), ...$values]);
    }

    public function test_text_longer_than_the_database_column_is_refused(): void
    {
        $client = $this->addClient();
        $vehicle = Vehicle::create(['client_id' => $client->client_id, 'plate_number' => '1234']);

        // SQLite does not check lengths, so these are the sizes in the migrations, which MySQL enforces.
        $clientLimits = ['full_name' => 100, 'phone' => 20, 'address' => 191];
        $vehicleLimits = ['plate_code' => 5, 'plate_number' => 10, 'make' => 50, 'model' => 50, 'color' => 30];

        foreach ($clientLimits as $field => $max) {
            $this->patchJson("/api/clients/{$client->client_id}", [$field => str_repeat('1', $max)])->assertOk();
            $this->patchJson("/api/clients/{$client->client_id}", [$field => str_repeat('1', $max + 1)])->assertJsonValidationErrors($field);
            $this->postJson('/api/clients', [$field => str_repeat('1', $max + 1)])->assertJsonValidationErrors($field);
        }
        foreach ($vehicleLimits as $field => $max) {
            $this->patchJson("/api/vehicles/{$vehicle->vehicle_id}", [$field => str_repeat('1', $max)])->assertOk();
            $this->patchJson("/api/vehicles/{$vehicle->vehicle_id}", [$field => str_repeat('1', $max + 1)])->assertJsonValidationErrors($field);
            $this->postJson('/api/vehicles', [$field => str_repeat('1', $max + 1)])->assertJsonValidationErrors($field);
        }
        $this->postJson('/api/reminders', ['title' => str_repeat('1', 151)])->assertJsonValidationErrors('title');
        $this->postJson('/api/message-templates', ['name' => str_repeat('1', 101)])->assertJsonValidationErrors('name');
        $this->postJson('/api/whatsapp-messages', ['phone' => str_repeat('1', 21)])->assertJsonValidationErrors('phone');
    }

    public function test_a_client_added_by_mistake_is_deleted_with_their_notifications(): void
    {
        $client = $this->addClient(['follow_up_date' => today()]);
        app(AdminNotificationService::class)->generateDailyNotifications();
        $this->assertSame(1, AdminNotification::where('client_id', $client->client_id)->count());

        $vehicle = Vehicle::create(['client_id' => $client->client_id, 'plate_number' => '1234']);
        $this->deleteJson("/api/clients/{$client->client_id}/force")->assertConflict();
        $this->assertSame(1, AdminNotification::count());

        $vehicle->delete();
        $this->deleteJson("/api/clients/{$client->client_id}/force")->assertOk();
        $this->assertModelMissing($client);
        $this->assertSame(0, AdminNotification::count());
    }

    public function test_a_vehicle_with_leads_is_not_deleted(): void
    {
        $client = $this->addClient();
        $vehicle = Vehicle::create(['client_id' => $client->client_id, 'plate_number' => '1234']);
        $lead = Lead::create([
            'client_id' => $client->client_id,
            'vehicle_id' => $vehicle->vehicle_id,
            'service_id' => Service::create(['name' => 'Insurance'])->service_id,
            'status_id' => $this->getStatusId('lead'),
        ]);

        $this->deleteJson("/api/vehicles/{$vehicle->vehicle_id}")->assertStatus(409)
            ->assertJsonPath('message', 'This vehicle is used by 1 lead, so it cannot be deleted.');
        $this->assertModelExists($vehicle);

        $lead->delete();
        $this->deleteJson("/api/vehicles/{$vehicle->vehicle_id}")->assertOk();
        $this->assertModelMissing($vehicle);
    }

    public function test_a_plate_is_registered_only_once(): void
    {
        $client = $this->addClient();
        $add = fn (?string $code, string $number) => $this->postJson('/api/vehicles', [
            'client_id' => $client->client_id, 'plate_code' => $code, 'plate_number' => $number,
        ]);

        $add('B', '1001')->assertCreated();
        $second = $add('M', '1001')->assertCreated()->json('data.vehicle_id');
        $add(null, '1001')->assertCreated();

        $add('B', '1001')->assertStatus(409)->assertJsonPath('message', 'The plate "B 1001" is already registered for "Ali".');
        $add(null, '1001')->assertStatus(409)->assertJsonPath('message', 'The plate "1001" is already registered for "Ali".');

        // An edit: changing only the letter also makes it the same plate; its own plate is not a duplicate.
        $this->patchJson("/api/vehicles/{$second}", ['plate_code' => 'B'])->assertStatus(409);
        $this->patchJson("/api/vehicles/{$second}", ['plate_code' => 'M', 'plate_number' => '1001', 'color' => 'Red'])->assertOk()
            ->assertJsonPath('data.color', 'Red');
        $this->assertDatabaseCount('vehicles', 3);
    }

    public function test_a_client_only_takes_a_client_status(): void
    {
        $client = $this->addClient();

        foreach (['lead', 'deal'] as $type) {
            $values = ['full_name' => 'Maya', 'phone' => '1', 'status_id' => $this->getStatusId($type)];
            $this->postJson('/api/clients', $values)->assertJsonValidationErrors('status_id');
            $this->patchJson("/api/clients/{$client->client_id}", $values)->assertJsonValidationErrors('status_id');
        }
        $this->postJson('/api/clients', ['full_name' => 'Maya', 'phone' => '1', 'status_id' => $this->getStatusId('client')])->assertCreated();
    }

    public function test_the_list_can_show_only_due_follow_ups(): void
    {
        $this->addClient(['full_name' => 'Late', 'follow_up_date' => today()->subDay()]);
        $this->addClient(['full_name' => 'Today', 'follow_up_date' => today()]);
        $this->addClient(['full_name' => 'Tomorrow', 'follow_up_date' => today()->addDay()]);
        $this->addClient(['full_name' => 'None']);
        $this->addClient(['full_name' => 'Archived', 'follow_up_date' => today(), 'archived_at' => now()]);

        $names = $this->getJson('/api/clients?follow_up_due=true')->assertOk()->json('data.*.full_name');

        $this->assertEqualsCanonicalizing(['Late', 'Today'], $names);
        $this->getJson('/api/clients?include_archived=true')->assertJsonPath('meta.total', 5);
    }

    public function test_one_client_comes_with_the_numbers_for_its_tabs(): void
    {
        $client = $this->addClient();
        Vehicle::create(['client_id' => $client->client_id, 'plate_number' => '1234']);

        $this->getJson("/api/clients/{$client->client_id}")->assertOk()
            ->assertJsonPath('data.vehicles_count', 1)
            ->assertJsonPath('data.reminders_count', 0)
            ->assertJsonPath('data.whatsapp_messages_count', 0);
    }
}
