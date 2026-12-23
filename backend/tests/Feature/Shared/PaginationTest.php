<?php

namespace Tests\Feature\Shared;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Reminders\Models\Reminder;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Models\Status;
use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use App\Shared\Pagination\PaginationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class PaginationTest extends TestCase
{
    use RefreshDatabase;

    public function test_scrolling_through_the_pages_shows_every_item_once(): void
    {
        $this->addServices(23);
        $this->actingAs(Admin::factory()->create());

        $names = [];
        foreach ([1 => 10, 2 => 10, 3 => 3] as $page => $count) {
            $response = $this->getJson("/api/services?search=service&page={$page}")->assertOk()->assertJsonCount($count, 'data')
                ->assertJsonPath('meta.current_page', $page)
                ->assertJsonPath('meta.last_page', 3)
                ->assertJsonPath('meta.per_page', 10);
            $names = [...$names, ...$response->json('data.*.name')];
        }

        $this->assertCount(23, array_unique($names));
        // The links keep the search, and a page after the last one is empty.
        $this->assertStringContainsString('search=service', $this->getJson('/api/services?search=service')->json('links.next'));
        $this->getJson('/api/services?page=4')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_the_page_size_cannot_be_changed_from_the_address(): void
    {
        $this->addServices(12);

        $this->actingAs(Admin::factory()->create())->getJson('/api/services?per_page=100')->assertJsonCount(10, 'data');
    }

    public function test_the_id_is_always_the_last_order(): void
    {
        $this->addServices(1);
        DB::enableQueryLog();

        app(PaginationService::class)->paginate(Service::query()->orderBy('is_active'));

        // The query is checked, not the result: SQLite returns equal rows by ID anyway, but MySQL does not promise it.
        $this->assertStringContainsString('order by "is_active" asc, "services"."service_id" asc', last(DB::getQueryLog())['query']);
    }

    public function test_every_list_is_paginated(): void
    {
        $this->actingAs(Admin::factory()->create());

        foreach (['clients', 'vehicles', 'reminders', 'notifications', 'message-templates', 'whatsapp-messages', 'services', 'loss-reasons', 'leads', 'deals'] as $list) {
            $this->getJson("/api/{$list}")->assertOk()->assertJsonPath('meta.current_page', 1)->assertJsonPath('meta.per_page', 10);
        }
    }

    public function test_clients_are_searched_by_name_phone_and_plate(): void
    {
        $statusId = Status::create(['type' => 'client', 'name' => 'Active', 'is_default' => true])->status_id;
        $ali = Client::create(['full_name' => 'Ali', 'phone' => '96170999888', 'status_id' => $statusId]);
        Vehicle::create(['client_id' => $ali->client_id, 'plate_code' => 'B', 'plate_number' => '7654']);
        Client::create(['full_name' => 'Ali Archived', 'phone' => '96170999888', 'status_id' => $statusId, 'archived_at' => now()]);
        Client::create(['full_name' => 'Sara', 'phone' => '96171123456', 'status_id' => $statusId]);
        $this->actingAs(Admin::factory()->create());

        // The archived client stays hidden in every search.
        foreach (['ali', '70999', '7654'] as $search) {
            $this->getJson("/api/clients?search={$search}")->assertJsonCount(1, 'data')->assertJsonPath('data.0.full_name', 'Ali');
        }
        $this->getJson('/api/vehicles?search=765')->assertJsonCount(1, 'data');
        $this->getJson('/api/vehicles?search=999')->assertJsonCount(0, 'data');
    }

    public function test_reminders_templates_and_messages_are_filtered_by_the_backend(): void
    {
        $statusId = Status::create(['type' => 'client', 'name' => 'Active', 'is_default' => true])->status_id;
        $ali = Client::create(['full_name' => 'Ali', 'phone' => '96170999888', 'status_id' => $statusId])->client_id;
        $sara = Client::create(['full_name' => 'Sara', 'phone' => '96171123456', 'status_id' => $statusId])->client_id;
        Reminder::create(['client_id' => $ali, 'title' => 'Old done', 'remind_at' => now()->subYear(), 'done_at' => now()]);
        Reminder::create(['client_id' => $ali, 'title' => 'Late', 'remind_at' => now()->subHour()]);
        Reminder::create(['client_id' => $sara, 'title' => 'Later', 'note' => 'insurance', 'remind_at' => now()->addDay()]);
        MessageTemplate::create(['purpose' => 'welcome', 'name' => 'Hello', 'body' => 'Welcome!', 'is_active' => true]);
        MessageTemplate::create(['purpose' => 'welcome', 'name' => 'Old hello', 'body' => 'Welcome!', 'is_active' => false]);
        MessageTemplate::create(['purpose' => 'reminder', 'name' => 'Expiry', 'body' => 'Expires soon', 'is_active' => true]);
        WhatsAppMessage::create(['client_id' => $ali, 'purpose' => 'welcome', 'phone' => '96170999888', 'body' => 'Welcome!']);
        WhatsAppMessage::create(['client_id' => $sara, 'purpose' => 'reminder', 'phone' => '96171123456', 'body' => 'Expires soon']);
        $this->actingAs(Admin::factory()->create());

        foreach ([
            // Open reminders first, then the done ones.
            'reminders' => ['title', ['Late', 'Later', 'Old done']],
            'reminders?state=pending' => ['title', ['Late', 'Later']],
            'reminders?state=overdue' => ['title', ['Late']],
            'reminders?state=done' => ['title', ['Old done']],
            'reminders?search=insurance' => ['title', ['Later']],
            // The search does not bring back what the other filters left out.
            "reminders?client_id={$ali}&search=l&state=pending" => ['title', ['Late']],
            'message-templates?purpose=welcome&is_active=true' => ['name', ['Hello']],
            'message-templates?search=soon' => ['name', ['Expiry']],
            'whatsapp-messages?search=sara' => ['body', ['Expires soon']],
            "whatsapp-messages?client_id={$ali}&purpose=welcome" => ['body', ['Welcome!']],
            "whatsapp-messages?client_id={$ali}&search=soon" => ['body', []],
        ] as $address => [$field, $expected]) {
            $this->assertSame($expected, $this->getJson("/api/{$address}")->assertOk()->json("data.*.{$field}"), $address);
        }
        $this->getJson('/api/reminders?state=wrong')->assertUnprocessable();
    }

    private function addServices(int $count): void
    {
        foreach (range(1, $count) as $number) {
            Service::create(['name' => "Service {$number}"]);
        }
    }
}
