<?php

namespace Tests\Feature\Shared;

use App\Features\Auth\Models\Admin;
use App\Features\ServiceCatalog\Models\Service;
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

    private function addServices(int $count): void
    {
        foreach (range(1, $count) as $number) {
            Service::create(['name' => "Service {$number}"]);
        }
    }
}
