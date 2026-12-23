<?php

namespace App\Features\Reminders\Services;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Reminders\Enums\NotificationType;
use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Models\Reminder;
use App\Features\Statuses\Enums\StatusKey;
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

    /**
     * Generates daily admin notifications for due follow-ups, due reminders, and expiring deals.
     * Uses dedupe_key so running the command multiple times never creates duplicates.
     *
     * @return array{follow_up: int, reminder: int, deal_expiry: int}
     */
    public function generateDailyNotifications(int $dealExpiryLeadDays = 7): array
    {
        $counts = [
            'follow_up' => 0,
            'reminder' => 0,
            'deal_expiry' => 0,
        ];

        $today = today();

        // 1. Follow-ups due today or earlier for active, non-blocked clients.
        $followUpClients = Client::query()
            ->whereNull('archived_at')
            ->whereNotNull('follow_up_date')
            ->whereDate('follow_up_date', '<=', $today)
            ->whereDoesntHave('status', fn ($q) => $q->where('system_key', StatusKey::Blocked))
            ->get();

        foreach ($followUpClients as $client) {
            $dueDate = $client->follow_up_date->toDateString();
            $created = AdminNotification::firstOrCreate(
                ['dedupe_key' => "follow_up:{$client->client_id}:{$dueDate}"],
                [
                    'type' => NotificationType::FollowUp,
                    'client_id' => $client->client_id,
                    'message' => "Follow-up due for {$client->full_name} ({$client->phone}).",
                    'due_on' => $dueDate,
                ]
            );
            if ($created->wasRecentlyCreated) {
                $counts['follow_up']++;
            }
        }

        // 2. Pending reminders whose remind_at has arrived.
        $dueReminders = Reminder::query()
            ->with('client')
            ->whereNull('done_at')
            ->where('remind_at', '<=', now())
            ->whereHas('client', fn ($q) => $q
                ->whereNull('archived_at')
                ->whereDoesntHave('status', fn ($s) => $s->where('system_key', StatusKey::Blocked)))
            ->get();

        foreach ($dueReminders as $reminder) {
            $dueDate = $reminder->remind_at->toDateString();
            $created = AdminNotification::firstOrCreate(
                ['dedupe_key' => "reminder:{$reminder->reminder_id}:{$dueDate}"],
                [
                    'type' => NotificationType::Reminder,
                    'client_id' => $reminder->client_id,
                    'reminder_id' => $reminder->reminder_id,
                    'message' => "Reminder due for {$reminder->client->full_name}: {$reminder->title}",
                    'due_on' => $dueDate,
                ]
            );
            if ($created->wasRecentlyCreated) {
                $counts['reminder']++;
            }
        }

        // 3. Active (non-cancelled) deals expiring within the configured window.
        $windowEnd = $today->copy()->addDays($dealExpiryLeadDays);
        $expiringDeals = Deal::query()
            ->with(['lead.client', 'lead.service'])
            ->whereNotNull('expires_at')
            ->whereDate('expires_at', '>=', $today)
            ->whereDate('expires_at', '<=', $windowEnd)
            ->whereDoesntHave('status', fn ($q) => $q->where('system_key', StatusKey::Cancelled))
            ->whereHas('lead.client', fn ($q) => $q
                ->whereNull('archived_at')
                ->whereDoesntHave('status', fn ($s) => $s->where('system_key', StatusKey::Blocked)))
            ->get();

        foreach ($expiringDeals as $deal) {
            $expiryDate = $deal->expires_at->toDateString();
            $client = $deal->lead->client;
            $serviceName = $deal->lead->service->name ?? 'Service';
            $created = AdminNotification::firstOrCreate(
                ['dedupe_key' => "deal_expiry:{$deal->deal_id}:{$expiryDate}"],
                [
                    'type' => NotificationType::DealExpiry,
                    'client_id' => $client->client_id,
                    'deal_id' => $deal->deal_id,
                    'message' => "Deal #{$deal->deal_id} ({$serviceName}) for {$client->full_name} expires on {$expiryDate}.",
                    'due_on' => $expiryDate,
                ]
            );
            if ($created->wasRecentlyCreated) {
                $counts['deal_expiry']++;
            }
        }

        return $counts;
    }
}
