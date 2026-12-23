<?php

namespace Database\Seeders;

use App\Features\LossReasons\Models\LossReason;
use Illuminate\Database\Seeder;

/**
 * The loss reasons every installation starts with. All are general, because the services list starts empty.
 */
class LossReasonSeeder extends Seeder
{
    public function run(): void
    {
        // Only for an empty list, so a reason the admin renamed or deleted does not come back.
        if (LossReason::query()->exists()) {
            return;
        }

        $names = [
            'Too expensive',
            'Chose another company',
            'No longer needs the service',
            'Did not respond',
            'Missing documents',
            'Sold the vehicle',
        ];

        foreach ($names as $name) {
            LossReason::create(['name' => $name, 'is_active' => true]);
        }
    }
}
