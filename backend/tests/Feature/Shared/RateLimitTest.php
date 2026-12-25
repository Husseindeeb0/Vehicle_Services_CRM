<?php

namespace Tests\Feature\Shared;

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
}
