<?php

namespace App\Features\Reminders\Services;

use App\Features\Clients\Models\Client;
use App\Features\Reminders\Models\Reminder;
use App\Features\Statuses\Enums\StatusKey;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class ReminderService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of reminders. Can be limited to one client or one state (pending, overdue or done). The search looks in
     * the title, note and client name.
     */
    public function getAll(?int $clientId = null, ?string $state = null, ?string $search = null): LengthAwarePaginator
    {
        // Done ones last: they are the oldest, so by date alone they would fill the first pages.
        $query = Reminder::with('client')->orderByRaw('done_at is not null')->orderBy('remind_at');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        match ($state) {
            'pending' => $query->whereNull('done_at'),
            'overdue' => $query->whereNull('done_at')->where('remind_at', '<', now()),
            'done' => $query->whereNotNull('done_at'),
            default => null,
        };

        if ($search) {
            // Grouped, or the "or" would also cancel the other filters.
            $query->where(fn ($query) => $query
                ->where('title', 'like', '%'.$search.'%')
                ->orWhere('note', 'like', '%'.$search.'%')
                ->orWhereRelation('client', 'full_name', 'like', '%'.$search.'%'));
        }

        return $this->paginationService->paginate($query);
    }

    public function create(array $data): Reminder
    {
        $client = Client::with('status')->findOrFail($data['client_id']);

        // Blocked or archived clients cannot receive new reminders.
        if ($client->status?->system_key === StatusKey::Blocked) {
            abort(409, "\"{$client->full_name}\" is blocked, so no new reminders can be set.");
        }

        if ($client->archived_at !== null) {
            abort(409, "\"{$client->full_name}\" is archived, so no new reminders can be set.");
        }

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
