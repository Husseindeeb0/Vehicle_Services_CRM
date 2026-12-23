<?php

namespace App\Features\Reminders\Services;

use App\Features\Reminders\Models\Reminder;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ReminderService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of reminders, the earliest first: all, or one client's, or only those not done yet.
     */
    public function getAll(?int $clientId = null, bool $onlyPending = false): LengthAwarePaginator
    {
        $query = Reminder::with('client')->orderBy('remind_at');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        if ($onlyPending) {
            $query->whereNull('done_at');
        }

        return $this->paginationService->paginate($query);
    }

    public function create(array $data): Reminder
    {
        $reminder = Reminder::create($data);

        return $reminder->load('client');
    }

    public function update(Reminder $reminder, array $data): Reminder
    {
        $reminder->update($data);

        return $reminder->fresh('client');
    }

    public function markAsDone(Reminder $reminder): Reminder
    {
        $reminder->update(['done_at' => now()]);

        return $reminder->fresh('client');
    }

    public function delete(Reminder $reminder): void
    {
        $reminder->delete();
    }
}
