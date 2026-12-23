<?php

namespace App\Features\Reminders\Services;

use App\Features\Clients\Models\Client;
use App\Features\Reminders\Models\Reminder;
use App\Features\Statuses\Enums\StatusKey;
use Illuminate\Database\Eloquent\Collection;

class ReminderService
{
    public function getAll(?int $clientId = null, bool $onlyPending = false): Collection
    {
        $query = Reminder::with('client')->orderBy('remind_at');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        if ($onlyPending) {
            $query->whereNull('done_at');
        }

        return $query->get();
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
