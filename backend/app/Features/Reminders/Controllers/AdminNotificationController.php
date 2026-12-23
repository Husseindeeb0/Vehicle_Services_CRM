<?php

namespace App\Features\Reminders\Controllers;

use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Services\AdminNotificationService;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class AdminNotificationController
{
    public function __construct(
        protected AdminNotificationService $notificationService
    ) {}

    public function index(PaginatedRequest $request): AnonymousResourceCollection
    {
        $onlyUnread = $request->boolean('unread');

        return JsonResource::collection($this->notificationService->getAll($onlyUnread));
    }

    public function check(): JsonResponse
    {
        $counts = $this->notificationService->generateDailyNotifications();

        return response()->json([
            'message' => 'Due notifications checked',
            'created' => $counts,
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
