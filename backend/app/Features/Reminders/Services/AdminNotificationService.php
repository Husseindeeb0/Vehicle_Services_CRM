<?php

namespace App\Features\Reminders\Services;

use App\Features\Reminders\Models\AdminNotification;
use Illuminate\Database\Eloquent\Collection;

class AdminNotificationService
{
    public function getAll(bool $onlyUnread = false): Collection
    {
        $query = AdminNotification::with(['client', 'reminder', 'deal'])
            ->latest('admin_notification_id');

        if ($onlyUnread) {
            $query->whereNull('read_at');
        }

        return $query->get();
    }

    public function markAsRead(AdminNotification $notification): AdminNotification
    {
        if (! $notification->read_at) {
            $notification->update(['read_at' => now()]);
        }

        return $notification->fresh(['client', 'reminder', 'deal']);
    }

    public function markAllAsRead(): int
    {
        return AdminNotification::whereNull('read_at')
            ->update(['read_at' => now()]);
    }
}
