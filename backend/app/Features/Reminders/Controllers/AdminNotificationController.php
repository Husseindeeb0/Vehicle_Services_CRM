<?php

namespace App\Features\Reminders\Controllers;

use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Services\AdminNotificationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminNotificationController
{
    public function __construct(
        protected AdminNotificationService $notificationService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $onlyUnread = $request->boolean('unread');

        return response()->json([
            'data' => $this->notificationService->getAll($onlyUnread),
        ], 200);
    }

    public function check(): JsonResponse
    {
        $counts = $this->notificationService->generateDailyNotifications();

        return response()->json([
            'message' => 'Due notifications checked',
            'created' => $counts,
            'data' => $this->notificationService->getAll(),
        ], 200);
    }

    public function markAsRead(AdminNotification $notification): JsonResponse
    {
        $updated = $this->notificationService->markAsRead($notification);

        return response()->json([
            'message' => 'Notification marked as read',
            'data' => $updated,
        ], 200);
    }

    public function markAllAsRead(): JsonResponse
    {
        $count = $this->notificationService->markAllAsRead();

        return response()->json([
            'message' => 'All notifications marked as read',
            'updated_count' => $count,
        ], 200);
    }
}
