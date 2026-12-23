<?php

namespace App\Features\Reminders\Controllers;

use App\Features\Reminders\Models\Reminder;
use App\Features\Reminders\Requests\Reminders\StoreReminderRequest;
use App\Features\Reminders\Requests\Reminders\UpdateReminderRequest;
use App\Features\Reminders\Services\ReminderService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReminderController
{
    public function __construct(
        protected ReminderService $reminderService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $clientId = $request->query('client_id');
        $onlyPending = $request->boolean('pending');

        return response()->json([
            'data' => $this->reminderService->getAll(
                $clientId ? (int) $clientId : null,
                $onlyPending
            ),
        ], 200);
    }

    public function store(StoreReminderRequest $request): JsonResponse
    {
        $reminder = $this->reminderService->create($request->validated());

        return response()->json([
            'message' => 'Reminder created successfully',
            'data' => $reminder,
        ], 201);
    }

    public function show(Reminder $reminder): JsonResponse
    {
        return response()->json([
            'data' => $reminder->load('client'),
        ], 200);
    }

    public function update(UpdateReminderRequest $request, Reminder $reminder): JsonResponse
    {
        $updated = $this->reminderService->update($reminder, $request->validated());

        return response()->json([
            'message' => 'Reminder updated successfully',
            'data' => $updated,
        ], 200);
    }

    public function markAsDone(Reminder $reminder): JsonResponse
    {
        $updated = $this->reminderService->markAsDone($reminder);

        return response()->json([
            'message' => 'Reminder marked as done',
            'data' => $updated,
        ], 200);
    }

    public function destroy(Reminder $reminder): JsonResponse
    {
        $this->reminderService->delete($reminder);

        return response()->json([
            'message' => 'Reminder deleted successfully',
        ], 200);
    }
}
