<?php

namespace Tests\Feature\Auth;

use App\Features\Auth\Models\Admin;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class ProfileTest extends TestCase
{
    use RefreshDatabase;

    private const array HEADERS = ['Origin' => 'http://localhost:5173'];

    public function test_guests_cannot_change_anything(): void
    {
        $this->patchJson('/api/auth/profile', ['name' => 'Rana'])->assertUnauthorized();
        $this->patchJson('/api/auth/password', [])->assertUnauthorized();
    }

    public function test_the_admin_changes_the_name_and_email(): void
    {
        $admin = Admin::factory()->create(['email' => 'old@example.com']);
        $this->actingAs($admin);

        $this->patchJson('/api/auth/profile', ['name' => 'Rana Itani', 'email' => 'new@example.com'])->assertOk()
            ->assertJsonPath('data.name', 'Rana Itani')
            ->assertJsonPath('data.email', 'new@example.com')
            ->assertJsonMissingPath('data.password');

        // Only what is sent changes, and keeping the own email is allowed.
        $this->patchJson('/api/auth/profile', ['email' => 'new@example.com'])->assertOk()->assertJsonPath('data.name', 'Rana Itani');
        $this->patchJson('/api/auth/profile', ['name' => ''])->assertJsonValidationErrors(['name']);
    }

    public function test_the_email_of_another_admin_is_refused_and_the_password_is_not_changed_here(): void
    {
        Admin::factory()->create(['email' => 'taken@example.com']);
        $admin = Admin::factory()->create();
        $this->actingAs($admin);

        $this->patchJson('/api/auth/profile', ['email' => 'taken@example.com'])->assertJsonValidationErrors(['email']);

        $this->patchJson('/api/auth/profile', ['name' => 'Rana', 'password' => 'changed-here'])->assertOk();
        $this->assertTrue(Hash::check('password', $admin->fresh()->password));
    }

    public function test_the_password_needs_the_current_one_the_same_new_one_twice_and_8_characters(): void
    {
        $admin = Admin::factory()->create();
        $this->actingAs($admin);
        $change = fn (string $current, string $new, string $repeated) => $this->patchJson('/api/auth/password', [
            'current_password' => $current,
            'password' => $new,
            'password_confirmation' => $repeated,
        ]);

        $change('wrong', 'new-password', 'new-password')->assertJsonValidationErrors(['current_password']);
        $change('password', 'new-password', 'other-password')->assertJsonValidationErrors(['password_confirmation']);
        $change('password', '1234567', '1234567')->assertJsonValidationErrors(['password']);
        $this->assertTrue(Hash::check('password', $admin->fresh()->password));

        $change('password', 'abcdefgh', 'abcdefgh')->assertOk();
        $this->assertTrue(Hash::check('abcdefgh', $admin->fresh()->password));
    }

    public function test_a_new_password_keeps_this_device_logged_in_and_logs_out_the_others(): void
    {
        $admin = Admin::factory()->create();
        $this->withHeaders(self::HEADERS)->postJson('/api/auth/login', ['email' => $admin->email, 'password' => 'password'])->assertOk();
        $this->getJson('/api/auth/me')->assertOk();

        // This device: still logged in after its own change.
        $this->patchJson('/api/auth/password', [
            'current_password' => 'password',
            'password' => 'new-password',
            'password_confirmation' => 'new-password',
        ])->assertOk();
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me')->assertOk();

        // Now it is "another device": the password changes somewhere else, and its session still knows the old one.
        $admin->fresh()->update(['password' => 'changed-elsewhere']);
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }
}
