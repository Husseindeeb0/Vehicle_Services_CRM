<?php

namespace Database\Seeders;

use App\Features\Statuses\Enums\StatusKey;
use App\Features\Statuses\Enums\StatusType;
use App\Features\Statuses\Models\Status;
use Illuminate\Database\Seeder;

/**
 * The statuses every installation starts with. Running it again changes nothing, also after the admin has renamed
 * or deleted some of them.
 */
class StatusSeeder extends Seeder
{
    public function run(): void
    {
        // The code relies on these, so each one must exist. Found by key, because the name may have been changed.
        $this->addSystemStatus(StatusType::Client, StatusKey::Blocked, 'Blocked', '#EF4444');
        $this->addSystemStatus(StatusType::Lead, StatusKey::Won, 'Won', '#22C55E');
        $this->addSystemStatus(StatusType::Lead, StatusKey::Lost, 'Lost', '#EF4444');
        $this->addSystemStatus(StatusType::Deal, StatusKey::Cancelled, 'Cancelled', '#EF4444');

        // The first of each type is its default.
        $this->addStatuses(StatusType::Client, ['Active' => '#22C55E', 'Inactive' => '#6B7280', 'VIP' => '#F59E0B']);
        $this->addStatuses(StatusType::Lead, ['New' => '#3B82F6', 'Contacted' => '#F59E0B', 'Negotiating' => '#8B5CF6']);
        $this->addStatuses(StatusType::Deal, ['In Progress' => '#3B82F6', 'Completed' => '#22C55E']);
    }

    private function addSystemStatus(StatusType $type, StatusKey $key, string $name, string $color): void
    {
        Status::firstOrCreate(['system_key' => $key], ['type' => $type, 'name' => $name, 'color' => $color]);
    }

    /**
     * Only for a type that has none yet, so a status the admin deleted does not come back.
     *
     * @param  array<string, string>  $statuses  name => color
     */
    private function addStatuses(StatusType $type, array $statuses): void
    {
        if (Status::query()->where('type', $type)->whereNull('system_key')->exists()) {
            return;
        }

        foreach ($statuses as $name => $color) {
            Status::create(['type' => $type, 'name' => $name, 'color' => $color, 'is_default' => $name === array_key_first($statuses)]);
        }
    }
}
