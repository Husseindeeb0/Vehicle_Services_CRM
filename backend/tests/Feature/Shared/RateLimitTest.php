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
}
