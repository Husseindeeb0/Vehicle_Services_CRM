<?php

namespace Tests\Feature\Auth;

use App\Features\Auth\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminsTest extends TestCase
{
    use RefreshDatabase;

    public function test_an_admin_can_be_added_and_can_log_in(): void
    {
        $values = ['name' => 'Sara', 'email' => 'sara@example.com', 'password' => 'secret123'];

        $this->postJson('/api/admins', $values)->assertUnauthorized();

        $this->actingAs(Admin::factory()->create(), 'web')->postJson('/api/admins', $values)->assertCreated()
            ->assertJsonPath('data.email', 'sara@example.com')
            ->assertJsonMissingPath('data.password');

        $this->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/auth/login', ['email' => 'sara@example.com', 'password' => 'secret123'])->assertOk();
    }
}
