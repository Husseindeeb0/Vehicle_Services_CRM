<?php

namespace App\Console\Commands;

use App\Features\Reminders\Services\AdminNotificationService;
use Illuminate\Console\Command;

class GenerateDailyNotifications extends Command
{
    protected $signature = 'notifications:generate-daily';

    protected $description = 'Create admin notifications for due follow-ups, due reminders, and expiring deals';

    public function handle(AdminNotificationService $notificationService): int
    {
        $counts = $notificationService->generateDailyNotifications();

        $this->info(
            "Notifications created — Follow-ups: {$counts['follow_up']}, Reminders: {$counts['reminder']}, Deal expiries: {$counts['deal_expiry']}"
        );

        return self::SUCCESS;
    }
}
