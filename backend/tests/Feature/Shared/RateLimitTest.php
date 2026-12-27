<?php

namespace Tests\Feature\Shared;

use App\Features\Auth\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class RateLimitTest extends TestCase
{
    use RefreshDatabase;

    public function test_login_allows_5_attempts_per_minute(): void
    {
        $form = ['email' => 'nobody@example.com', 'password' => 'wrong'];

        foreach (range(1, 5) as $attempt) {
            $this->postJson('/api/auth/login', $form)->assertUnprocessable();
        }
        $this->postJson('/api/auth/login', $form)->assertTooManyRequests()->assertJsonStructure(['message', 'retry_after']);

        $this->travel(61)->seconds();
        $this->postJson('/api/auth/login', $form)->assertUnprocessable();
    }

    public function test_one_email_allows_10_attempts_per_minute_from_all_addresses_together(): void
    {
        $login = fn (int $address, string $email) => $this->withServerVariables(['REMOTE_ADDR' => "10.0.0.{$address}"])
            ->postJson('/api/auth/login', ['email' => $email, 'password' => 'wrong']);

        foreach (range(1, 10) as $address) {
            $login($address, 'admin@example.com')->assertUnprocessable();
        }
        // A new address, and capital letters do not help either.
        $login(11, 'admin@example.com')->assertTooManyRequests();
        $login(12, 'Admin@Example.com')->assertTooManyRequests();

        // Another email is not blocked.
        $login(13, 'other@example.com')->assertUnprocessable();
    }

    public function test_the_general_limit_counts_each_admin_alone_and_uses_the_settings(): void
    {
        config(['rate_limits.api' => ['max_attempts' => 2, 'wait_seconds' => 30]]);
        $this->actingAs(Admin::factory()->create());

        $this->getJson('/api/clients')->assertOk();
        $this->getJson('/api/leads')->assertOk();
        $this->getJson('/api/deals')->assertTooManyRequests()->assertJsonPath('retry_after', 30)
            ->assertJsonPath('message', 'Too many requests were sent in a short time. This limit keeps the system fast.');

        $this->travel(31)->seconds();
        $this->getJson('/api/deals')->assertOk();
        $this->getJson('/api/deals')->assertOk();
        $this->getJson('/api/deals')->assertTooManyRequests();

        $this->actingAs(Admin::factory()->create())->getJson('/api/deals')->assertOk();
    }

    public function test_the_excel_files_of_all_reports_are_counted_together(): void
    {
        config(['rate_limits.exports' => ['max_attempts' => 2, 'wait_seconds' => 60]]);
        $this->actingAs(Admin::factory()->create());

        $this->get('/api/reports/deals/export')->assertOk();
        $this->get('/api/reports/services/export')->assertOk();
        $this->getJson('/api/reports/clients/export')->assertTooManyRequests()->assertJsonStructure(['message', 'retry_after']);

        // The report itself still opens.
        $this->getJson('/api/reports/deals')->assertOk();
    }
}
