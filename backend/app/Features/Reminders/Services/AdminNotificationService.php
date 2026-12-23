<?php

namespace App\Features\Reminders\Services;

use App\Features\Reminders\Models\AdminNotification;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class AdminNotificationService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of notifications, newest first. With only the unread ones, meta.total is the number for the bell.
     */
    public function getAll(bool $onlyUnread = false): LengthAwarePaginator
    {
        $query = AdminNotification::with(['client', 'reminder', 'deal'])
            ->latest('admin_notification_id');

        if ($onlyUnread) {
            $query->whereNull('read_at');
        }

        return $this->paginationService->paginate($query);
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
