<?php

namespace Database\Seeders;

use App\Features\Auth\Models\Admin;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        $this->call([StatusSeeder::class, LossReasonSeeder::class, MessageTemplateSeeder::class]);

        // Everybody can read its password in the code, so it never exists on a real server.
        if (! app()->isProduction()) {
            Admin::factory()->create([
                'name' => 'Test Admin',
                'email' => 'test@example.com',
            ]);
        }
    }
}
