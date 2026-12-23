<?php

namespace Tests\Feature\Auth;

use App\Features\Auth\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class AuthCookieTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_log_in_check_me_and_log_out_with_sanctum_cookies(): void
    {
        $admin = Admin::factory()->create([
            'email' => 'admin@autocrm.com',
            'password' => Hash::make('secret123'),
        ]);

        // Unauthenticated requests are rejected.
        $this->getJson('/api/auth/me')->assertUnauthorized();

        // Stateful SPA request from SANCTUM_STATEFUL_DOMAINS logs in via session cookie (no personal access token).
        $headers = ['Origin' => 'http://localhost:5173'];

        $this->withHeaders($headers)
            ->get('/sanctum/csrf-cookie')
            ->assertNoContent();

        $login = $this->withHeaders($headers)->postJson('/api/auth/login', [
            'email' => 'admin@autocrm.com',
            'password' => 'secret123',
        ]);

        $login->assertOk()
            ->assertJsonPath('data.admin.email', 'admin@autocrm.com')
            ->assertJsonMissingPath('data.token');

        $this->assertDatabaseCount('personal_access_tokens', 0);

        // Session cookie authenticates /api/auth/me.
        $this->withHeaders($headers)
            ->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.admin_id', $admin->admin_id);

        // Logout invalidates the session.
        $this->withHeaders($headers)
            ->postJson('/api/auth/logout')
            ->assertOk();

        $this->assertGuest('web');
    }

    public function test_invalid_credentials_return_validation_error(): void
    {
        Admin::factory()->create([
            'email' => 'admin@autocrm.com',
            'password' => Hash::make('secret123'),
        ]);

        $this->withHeaders(['Origin' => 'http://localhost:5173'])
            ->postJson('/api/auth/login', [
                'email' => 'admin@autocrm.com',
                'password' => 'wrong-password',
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email']);
    }
}
