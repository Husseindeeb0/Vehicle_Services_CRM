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

    public function test_the_only_admin_and_the_own_account_cannot_be_deleted(): void
    {
        $admin = Admin::factory()->create();
        $this->actingAs($admin);

        $this->deleteJson("/api/admins/{$admin->admin_id}")->assertConflict()
            ->assertJsonPath('message', 'This is the only admin account, so it cannot be deleted.');

        $other = Admin::factory()->create();
        $this->deleteJson("/api/admins/{$admin->admin_id}")->assertConflict()
            ->assertJsonPath('message', 'You cannot delete your own account. Another admin has to do it.');
        $this->assertModelExists($admin);

        $this->deleteJson("/api/admins/{$other->admin_id}")->assertOk();
        $this->assertModelMissing($other);
    }
}
