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
use Database\Seeders\MessageTemplateSeeder;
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

        // Unused and without a key at first, so it can still be deleted at the end.
        $templateId = $this->postJson('/api/message-templates', [
            'name' => 'Welcome Lead',
            'body' => 'Hello {client_name}, your car {plate_number} for {service} is registered!',
        ])->assertCreated()->json('data.message_template_id');
        MessageTemplate::whereKey($templateId)->update(['system_key' => 'welcome']);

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
            'phone' => $client->phone,
            'body' => 'Hello {client_name}, {service}!',
        ])->assertCreated();

        $log->assertJsonPath('data.body', 'Hello Maya Karim, Mecanique!');
        $this->assertNotNull($client->fresh()->welcome_sent_at);

        // Second welcome is refused with 409.
        $this->postJson('/api/whatsapp-messages', [
            'client_id' => $client->client_id,
            'message_template_id' => $templateId,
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

        // A fixed template is never deleted, another unused one is.
        $this->deleteJson("/api/message-templates/{$templateId}")->assertStatus(409);
        MessageTemplate::whereKey($templateId)->update(['system_key' => null]);
        $this->assertNotNull(MessageTemplate::find($templateId));
        $this->deleteJson("/api/message-templates/{$templateId}")->assertOk();
    }

    public function test_a_deal_is_alerted_30_and_7_days_before_it_expires(): void
    {
        $client = Client::create(['full_name' => 'Ali', 'phone' => '1', 'status_id' => $this->activeClientStatusId()]);
        $service = Service::create(['name' => 'Insurance']);
        $addDeal = fn (int $days) => Deal::create([
            'lead_id' => Lead::create([
                'client_id' => $client->client_id,
                'service_id' => $service->service_id,
                'status_id' => Status::query()->where('system_key', StatusKey::Won)->valueOrFail('status_id'),
                'closed_at' => now(),
            ])->lead_id,
            'status_id' => Status::query()->where('type', 'deal')->where('is_default', true)->valueOrFail('status_id'),
            'amount' => '300',
            'expires_at' => today()->addDays($days)->toDateString(),
        ]);
        $deal = $addDeal(31);
        $countAlerts = function (Deal $deal): int {
            $this->artisan('notifications:generate-daily')->assertExitCode(0);

            return AdminNotification::where('deal_id', $deal->deal_id)->count();
        };

        $this->assertSame(0, $countAlerts($deal));
        $this->travel(1)->days();
        $this->assertSame(1, $countAlerts($deal), '30 days left');
        $this->travel(22)->days();
        $this->assertSame(1, $countAlerts($deal), '8 days left');
        $this->travel(1)->days();
        $this->assertSame(2, $countAlerts($deal), '7 days left');
        $this->travel(3)->days();
        $this->assertSame(2, $countAlerts($deal), '4 days left');

        // A deal added late gets one alert, not both together.
        $this->assertSame(1, $countAlerts($addDeal(5)));
    }

    /**
     * @param  array<string, mixed>  $values
     */
    private function addLead(Client $client, string $service, array $values = [], string $status = 'New'): Lead
    {
        return Lead::create([
            'client_id' => $client->client_id,
            'service_id' => Service::firstOrCreate(['name' => $service])->service_id,
            'status_id' => Status::query()->where('type', 'lead')->where('name', $status)->valueOrFail('status_id'),
            'closed_at' => in_array($status, ['Won', 'Lost'], true) ? now() : null,
            ...$values,
        ]);
    }

    private function addDeal(Client $client, string $service, ?string $expiresAt, string $status = 'In Progress'): Deal
    {
        return Deal::create([
            'lead_id' => $this->addLead($client, $service, status: 'Won')->lead_id,
            'status_id' => Status::query()->where('type', 'deal')->where('name', $status)->valueOrFail('status_id'),
            'expires_at' => $expiresAt,
        ]);
    }

    private function addClient(string $name): Client
    {
        return Client::create(['full_name' => $name, 'phone' => '1', 'status_id' => $this->activeClientStatusId()]);
    }

    public function test_one_follow_up_message_a_day_and_only_active_templates(): void
    {
        $this->asAdmin();
        $this->seed(MessageTemplateSeeder::class);
        $client = $this->addClient('Ali');
        $lead = $this->addLead($client, 'Insurance');
        $followUp = MessageTemplate::firstWhere('system_key', 'follow_up');
        $message = ['client_id' => $client->client_id, 'lead_id' => $lead->lead_id, 'message_template_id' => $followUp->message_template_id, 'phone' => '1', 'body' => 'Hello'];
        $refused = 'A follow-up message was already sent to "Ali" today.';

        $this->postJson('/api/whatsapp-messages/prepare', $message)->assertOk();
        $first = $this->postJson('/api/whatsapp-messages', $message)->assertCreated()->assertJsonPath('data.purpose', 'follow_up')->json('data.whatsapp_message_id');
        $this->postJson('/api/whatsapp-messages/prepare', $message)->assertStatus(409)->assertJsonPath('message', $refused);
        $this->postJson('/api/whatsapp-messages', $message)->assertStatus(409)->assertJsonPath('message', $refused);

        // Another template and a written text are not limited, also when the template was a follow-up before the keys.
        $other = MessageTemplate::create(['purpose' => 'follow_up', 'name' => 'Missing documents', 'body' => 'Hi', 'is_active' => true]);
        $withOther = [...$message, 'message_template_id' => $other->message_template_id];
        $this->postJson('/api/whatsapp-messages', $withOther)->assertCreated()->assertJsonPath('data.purpose', null);
        $this->postJson('/api/whatsapp-messages', [...$message, 'message_template_id' => null])->assertCreated();

        // Undoing it allows another one, and so does the next day.
        $this->deleteJson("/api/whatsapp-messages/{$first}")->assertOk();
        $this->postJson('/api/whatsapp-messages', $message)->assertCreated();
        $this->travel(1)->days();
        $this->postJson('/api/whatsapp-messages', $message)->assertCreated();

        $other->update(['is_active' => false]);
        $this->postJson('/api/whatsapp-messages/prepare', $withOther)->assertStatus(409);
        $this->postJson('/api/whatsapp-messages', $withOther)->assertStatus(409);
    }

    public function test_one_reminder_message_a_day_counted_apart_from_the_follow_up(): void
    {
        $this->asAdmin();
        $this->seed(MessageTemplateSeeder::class);
        $client = $this->addClient('Ali');
        $lead = $this->addLead($client, 'Insurance');
        $send = fn (string $key) => $this->postJson('/api/whatsapp-messages', [
            'client_id' => $client->client_id,
            'lead_id' => $lead->lead_id,
            'message_template_id' => MessageTemplate::where('system_key', $key)->valueOrFail('message_template_id'),
            'phone' => '1',
            'body' => 'Hello',
        ]);

        $send('reminder')->assertCreated()->assertJsonPath('data.purpose', 'reminder');
        $send('reminder')->assertStatus(409)->assertJsonPath('message', 'A reminder message was already sent to "Ali" today.');
        $send('follow_up')->assertCreated();

        $this->travel(1)->days();
        $send('reminder')->assertCreated();
    }

    public function test_general_allows_only_the_welcome_template_or_a_written_text(): void
    {
        $this->asAdmin();
        $this->seed(MessageTemplateSeeder::class);
        $client = $this->addClient('New Client');
        [$welcome, $followUp] = [MessageTemplate::firstWhere('system_key', 'welcome'), MessageTemplate::firstWhere('system_key', 'follow_up')];
        $message = ['client_id' => $client->client_id, 'phone' => '1', 'body' => 'Welcome!'];

        // A written "Welcome!" is only a text: the real welcome is still allowed after it, without any lead.
        $this->postJson('/api/whatsapp-messages', $message)->assertCreated()->assertJsonPath('data.purpose', null);
        $this->postJson('/api/whatsapp-messages', [...$message, 'message_template_id' => $followUp->message_template_id])
            ->assertStatus(409)->assertJsonPath('message', 'Choose the lead or deal that "Follow-Up" is about.');
        $withWelcome = [...$message, 'message_template_id' => $welcome->message_template_id];
        $this->postJson('/api/whatsapp-messages', $withWelcome)->assertCreated()->assertJsonPath('data.purpose', 'welcome')->assertJsonPath('data.lead_id', null);
        $this->assertNotNull($client->refresh()->welcome_sent_at);
        $this->postJson('/api/whatsapp-messages/prepare', $withWelcome)->assertStatus(409);
    }

    public function test_placeholders_never_use_a_closed_lead_and_are_never_sent_empty(): void
    {
        $this->asAdmin();
        $client = $this->addClient('Sara');
        $this->addLead($client, 'Closed service', status: 'Lost');
        $this->addDeal($client, 'Expired service', today()->subDay()->toDateString());
        $message = ['client_id' => $client->client_id, 'phone' => '1', 'body' => '{client_name}: {service} until {expires_at}'];
        $refused = 'There is no value for {service}. Write it yourself or remove it from the message.';

        foreach (['/api/whatsapp-messages/prepare', '/api/whatsapp-messages'] as $url) {
            $this->postJson($url, $message)->assertStatus(409)->assertJsonPath('message', $refused);
        }
        $this->assertDatabaseCount('whatsapp_messages', 0);

        // With an active deal the same general text is filled, but the message stays the client's own.
        $day = today()->addDays(5)->toDateString();
        $this->addDeal($client, 'Insurance', $day);
        $this->postJson('/api/whatsapp-messages', $message)->assertCreated()
            ->assertJsonPath('data.body', "Sara: Insurance until {$day}")
            ->assertJsonPath('data.lead_id', null);

        // A template that was only chosen is shown with what is missing.
        $lead = $this->addLead($client, 'Mecanique');
        $template = MessageTemplate::create(['name' => 'Expiry', 'body' => '{service} until {expires_at}', 'is_active' => true]);
        $this->postJson('/api/whatsapp-messages/prepare', ['client_id' => $client->client_id, 'lead_id' => $lead->lead_id, 'message_template_id' => $template->message_template_id])
            ->assertOk()->assertJsonPath('data.body', 'Mecanique until {expires_at}');
    }

    public function test_messages_are_about_open_leads_and_active_deals_only(): void
    {
        $this->getJson('/api/whatsapp-messages/leads?client_id=1')->assertUnauthorized();

        config(['pagination.per_page' => 2]);
        $this->asAdmin();
        $client = $this->addClient('Ali');
        $open = $this->addLead($client, 'Insurance');
        $today = $this->addDeal($client, 'Mecanique', today()->toDateString());
        $noDate = $this->addDeal($client, 'Licence', null);
        $refused = [
            $this->addLead($client, 'Insurance', status: 'Lost')->lead_id,
            $this->addDeal($client, 'Insurance', today()->subDay()->toDateString())->lead_id,
            $this->addDeal($client, 'Insurance', today()->addYear()->toDateString(), 'Cancelled')->lead_id,
        ];
        $other = $this->addLead($this->addClient('Sara'), 'Insurance');
        $url = "/api/whatsapp-messages/leads?client_id={$client->client_id}";

        // The three closed ones are newer, and do not hide the older open lead.
        $this->getJson($url)->assertOk()->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.deal_id', $noDate->deal_id)->assertJsonPath('data.0.expires_at', null)
            ->assertJsonPath('data.1.expires_at', today()->toDateString());
        $this->getJson("{$url}&page=2")->assertOk()->assertJsonPath('data.0.lead_id', $open->lead_id)->assertJsonPath('data.0.deal_id', null);
        $this->getJson("{$url}&search=mecan")->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.lead_id', $today->lead_id);
        $this->getJson('/api/whatsapp-messages/leads')->assertUnprocessable();

        $message = ['client_id' => $client->client_id, 'phone' => '1', 'body' => 'Hello'];
        $this->postJson('/api/whatsapp-messages', [...$message, 'lead_id' => $today->lead_id])->assertCreated()->assertJsonPath('data.lead_id', $today->lead_id);
        foreach ($refused as $leadId) {
            $this->postJson('/api/whatsapp-messages', [...$message, 'lead_id' => $leadId])->assertStatus(409)
                ->assertJsonPath('message', 'This lead is lost, or its deal was cancelled or has expired, so no message can be sent about it.');
        }
        $this->postJson('/api/whatsapp-messages', [...$message, 'lead_id' => $other->lead_id])->assertStatus(409)
            ->assertJsonPath('message', 'This lead does not belong to "Ali".');
    }

    public function test_the_template_seeder_marks_old_templates_and_repeats_nothing(): void
    {
        $old = MessageTemplate::create(['purpose' => 'welcome', 'name' => 'Our welcome', 'body' => 'Hi', 'is_active' => true]);

        $this->seed(MessageTemplateSeeder::class);
        $old->refresh()->update(['name' => 'Renamed']);
        $this->seed(MessageTemplateSeeder::class);

        $this->assertDatabaseCount('message_templates', 3);
        $this->assertSame(['welcome', 'Renamed', 'Hi'], [$old->system_key, $old->name, $old->body]);
        $this->asAdmin()->getJson('/api/message-templates?system_key=welcome')->assertOk()->assertJsonPath('meta.total', 1)->assertJsonPath('data.0.name', 'Renamed');
        $this->deleteJson("/api/message-templates/{$old->message_template_id}")->assertStatus(409);
    }
}
