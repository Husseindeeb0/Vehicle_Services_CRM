<?php

namespace Tests\Feature\RemindersAndWhatsApp;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\Reminders\Enums\NotificationType;
use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Models\Reminder;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\Statuses\Models\Status;
use App\Features\WhatsApp\Models\MessageTemplate;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RemindersAndWhatsAppTest extends TestCase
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

    private function activeClientStatusId(): int
    {
        return Status::query()
            ->where('type', 'client')
            ->where('is_default', true)
            ->valueOrFail('status_id');
    }

    public function test_reminder_crud_and_blocked_client_refusal(): void
    {
        $this->asAdmin();

        $client = Client::create([
            'full_name' => 'Fatima Zreik',
            'phone' => '96171123456',
            'status_id' => $this->activeClientStatusId(),
        ]);

        // Create
        $create = $this->postJson('/api/reminders', [
            'client_id' => $client->client_id,
            'title' => 'Call for oil change',
            'note' => 'Prefers morning call',
            'remind_at' => '2026-12-25 10:00:00',
        ]);
        $create->assertCreated()
            ->assertJsonPath('data.title', 'Call for oil change');

        $reminderId = $create->json('data.reminder_id');

        // Mark done
        $this->patchJson("/api/reminders/{$reminderId}/done")
            ->assertOk()
            ->assertJsonPath('data.reminder_id', $reminderId);

        $this->assertNotNull(Reminder::findOrFail($reminderId)->done_at);

        // Blocked client cannot receive a reminder
        $blockedStatusId = Status::query()
            ->where('system_key', StatusKey::Blocked)
            ->valueOrFail('status_id');
        $blockedClient = Client::create([
            'full_name' => 'Blocked Person',
            'phone' => '96171000000',
            'status_id' => $blockedStatusId,
        ]);

        $this->postJson('/api/reminders', [
            'client_id' => $blockedClient->client_id,
            'title' => 'Should fail',
            'remind_at' => '2026-12-25 10:00:00',
        ])->assertStatus(409);
    }

    public function test_daily_scheduler_generates_admin_notifications_without_duplicates_or_auto_whatsapp(): void
    {
        $client = Client::create([
            'full_name' => 'Ali Hassan',
            'phone' => '96170999888',
            'status_id' => $this->activeClientStatusId(),
            'follow_up_date' => today()->toDateString(),
        ]);

        $vehicle = Vehicle::create([
            'client_id' => $client->client_id,
            'plate_code' => 'B',
            'plate_number' => '123456',
        ]);

        Reminder::create([
            'client_id' => $client->client_id,
            'title' => 'Check registration renewal',
            'remind_at' => now()->subHour(),
        ]);

        $service = Service::create(['name' => 'Insurance', 'is_active' => true]);
        $wonStatusId = Status::query()->where('system_key', StatusKey::Won)->valueOrFail('status_id');
        $dealStatusId = Status::query()->where('type', 'deal')->where('is_default', true)->valueOrFail('status_id');

        $lead = Lead::create([
            'client_id' => $client->client_id,
            'vehicle_id' => $vehicle->vehicle_id,
            'service_id' => $service->service_id,
            'status_id' => $wonStatusId,
            'amount' => '300',
            'closed_at' => now(),
        ]);

        Deal::create([
            'lead_id' => $lead->lead_id,
            'status_id' => $dealStatusId,
            'amount' => '300',
            'expires_at' => today()->addDays(3)->toDateString(),
        ]);

        $this->artisan('notifications:generate-daily')->assertExitCode(0);
        // Running a second time must not create duplicates.
        $this->artisan('notifications:generate-daily')->assertExitCode(0);

        $this->assertDatabaseCount('admin_notifications', 3);
        $this->assertDatabaseHas('admin_notifications', ['type' => NotificationType::FollowUp->value]);
        $this->assertDatabaseHas('admin_notifications', ['type' => NotificationType::Reminder->value]);
        $this->assertDatabaseHas('admin_notifications', ['type' => NotificationType::DealExpiry->value]);

        // Crucial: scheduler never auto-logs WhatsApp messages or sets welcome_sent_at.
        $this->assertDatabaseCount('whatsapp_messages', 0);
        $this->assertNull($client->fresh()->welcome_sent_at);

        // Admin can read & mark all as read.
        $this->asAdmin();
        $this->getJson('/api/notifications?unread=1')
            ->assertOk()
            ->assertJsonCount(3, 'data');

        $this->patchJson('/api/notifications/read-all')
            ->assertOk()
            ->assertJsonPath('updated_count', 3);

        $this->assertSame(0, AdminNotification::whereNull('read_at')->count());
    }

    public function test_whatsapp_prepare_fills_placeholders_and_undo_clears_welcome(): void
    {
        $this->asAdmin();

        $client = Client::create([
            'full_name' => 'Maya Karim',
            'phone' => '96171222333',
            'status_id' => $this->activeClientStatusId(),
        ]);

        $vehicle = Vehicle::create([
            'client_id' => $client->client_id,
            'plate_code' => 'M',
            'plate_number' => '554433',
        ]);

        $service = Service::create(['name' => 'Mecanique', 'is_active' => true]);
        $leadStatusId = Status::query()->where('type', 'lead')->where('is_default', true)->valueOrFail('status_id');

        $lead = Lead::create([
            'client_id' => $client->client_id,
            'vehicle_id' => $vehicle->vehicle_id,
            'service_id' => $service->service_id,
            'status_id' => $leadStatusId,
        ]);

        $templateRes = $this->postJson('/api/message-templates', [
            'purpose' => 'welcome',
            'name' => 'Welcome Lead',
            'body' => 'Hello {client_name}, your car {plate_number} for {service} is registered!',
            'is_active' => true,
        ])->assertCreated();

        $templateId = $templateRes->json('data.message_template_id');

        // Prepare resolves placeholders from DB.
        $prep = $this->postJson('/api/whatsapp-messages/prepare', [
            'client_id' => $client->client_id,
            'message_template_id' => $templateId,
            'lead_id' => $lead->lead_id,
        ])->assertOk();

        $expectedText = 'Hello Maya Karim, your car M 554433 for Mecanique is registered!';
        $prep->assertJsonPath('data.body', $expectedText);

        // Even if someone posts unrendered placeholders to store, backend resolves them before saving.
        $log = $this->postJson('/api/whatsapp-messages', [
            'client_id' => $client->client_id,
            'lead_id' => $lead->lead_id,
            'message_template_id' => $templateId,
            'purpose' => 'welcome',
            'phone' => $client->phone,
            'body' => 'Hello {client_name}, {service}!',
        ])->assertCreated();

        $log->assertJsonPath('data.body', 'Hello Maya Karim, Mecanique!');
        $this->assertNotNull($client->fresh()->welcome_sent_at);

        // Second welcome is refused with 409.
        $this->postJson('/api/whatsapp-messages', [
            'client_id' => $client->client_id,
            'purpose' => 'welcome',
            'phone' => $client->phone,
            'body' => 'Duplicate welcome',
        ])->assertStatus(409);

        // Deleting a used template is refused with 409.
        $this->deleteJson("/api/message-templates/{$templateId}")->assertStatus(409);

        // Undoing the welcome confirmation deletes the row and clears welcome_sent_at.
        $msgId = $log->json('data.whatsapp_message_id');
        $this->deleteJson("/api/whatsapp-messages/{$msgId}")->assertOk();
        $this->assertNull($client->fresh()->welcome_sent_at);
        $this->assertDatabaseCount('whatsapp_messages', 0);

        // Unused template can now be deleted cleanly.
        $this->assertNotNull(MessageTemplate::find($templateId));
        $this->deleteJson("/api/message-templates/{$templateId}")->assertOk();
    }
}
