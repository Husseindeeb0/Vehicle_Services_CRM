<?php

namespace Tests\Feature\Shared;

use App\Features\Auth\Models\Admin;
use App\Features\Clients\Models\Client;
use App\Features\Statuses\Enums\StatusType;
use App\Features\Statuses\Models\Status;
use App\Shared\Idempotency\IdempotencyKey;
use Database\Seeders\StatusSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Str;
use PHPUnit\Framework\Attributes\TestWith;
use Tests\TestCase;

class IdempotencyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->seed(StatusSeeder::class);
        $this->actingAs(Admin::factory()->create());
    }

    public function test_the_same_request_twice_saves_once_and_gives_the_same_answer(): void
    {
        $headers = ['Idempotency-Key' => (string) Str::uuid()];

        $first = $this->postJson('/api/clients', $this->clientForm(), $headers)->assertCreated();
        $second = $this->postJson('/api/clients', $this->clientForm(), $headers)->assertCreated();

        $this->assertSame($first->json(), $second->json());
        $this->assertDatabaseCount('clients', 1);
    }

    public function test_another_key_saves_another_record(): void
    {
        // Two members of a family can have the same name and phone, so this is allowed.
        $this->postJson('/api/clients', $this->clientForm())->assertCreated();
        $this->postJson('/api/clients', $this->clientForm())->assertCreated();

        $this->assertDatabaseCount('clients', 2);
    }

    public function test_a_form_changed_after_it_was_saved_is_refused(): void
    {
        $headers = ['Idempotency-Key' => (string) Str::uuid()];
        $this->postJson('/api/clients', $this->clientForm(), $headers)->assertCreated();

        $this->postJson('/api/clients', $this->clientForm('Another Name'), $headers)
            ->assertConflict()
            ->assertJsonPath('message', 'This was already saved. Reload the page to see it.');

        $this->assertSame(['Rana Itani'], Client::query()->pluck('full_name')->all());
    }

    public function test_a_refused_form_can_be_corrected_and_sent_again_with_the_same_key(): void
    {
        $headers = ['Idempotency-Key' => (string) Str::uuid()];

        $this->postJson('/api/clients', $this->clientForm(''), $headers)->assertUnprocessable();
        $this->assertDatabaseCount('idempotency_keys', 0);

        $this->postJson('/api/clients', $this->clientForm(), $headers)->assertCreated();
        $this->assertDatabaseCount('clients', 1);
    }

    public function test_the_key_of_one_admin_does_not_show_the_answer_to_another(): void
    {
        $headers = ['Idempotency-Key' => (string) Str::uuid()];
        $this->postJson('/api/clients', $this->clientForm(), $headers)->assertCreated();

        $this->actingAs(Admin::factory()->create());
        $this->postJson('/api/clients', $this->clientForm(), $headers)->assertCreated();

        $this->assertDatabaseCount('clients', 2);
    }

    public function test_a_request_without_a_valid_key_is_refused(): void
    {
        $this->postJson('/api/clients', $this->clientForm(), ['Idempotency-Key' => ''])->assertBadRequest();
        $this->postJson('/api/clients', $this->clientForm(), ['Idempotency-Key' => 'abc'])->assertBadRequest();

        $this->assertDatabaseCount('clients', 0);
    }

    #[TestWith(['api/clients'])]
    #[TestWith(['api/vehicles'])]
    #[TestWith(['api/reminders'])]
    #[TestWith(['api/message-templates'])]
    #[TestWith(['api/whatsapp-messages'])]
    #[TestWith(['api/loss-reasons'])]
    public function test_the_route_is_protected_after_the_login_check(string $uri): void
    {
        $route = collect(Route::getRoutes()->getRoutes())->first(fn ($route) => $route->uri() === $uri && in_array('POST', $route->methods(), true));
        $middleware = $route->gatherMiddleware();

        $this->assertContains('idempotent', $middleware);
        $this->assertLessThan(array_search('idempotent', $middleware, true), array_search('auth:sanctum', $middleware, true));
    }

    public function test_old_keys_are_deleted(): void
    {
        $this->postJson('/api/clients', $this->clientForm())->assertCreated();
        $this->travel(25)->hours();
        $this->postJson('/api/clients', $this->clientForm())->assertCreated();

        $this->artisan('model:prune', ['--model' => [IdempotencyKey::class]])->assertSuccessful();

        $this->assertDatabaseCount('idempotency_keys', 1);
        $this->assertDatabaseCount('clients', 2);
    }

    /**
     * @return array<string, mixed>
     */
    private function clientForm(string $name = 'Rana Itani'): array
    {
        return [
            'full_name' => $name,
            'phone' => '96171123456',
            'status_id' => Status::query()->where('type', StatusType::Client)->where('is_default', true)->value('status_id'),
        ];
    }
}
