<?php

namespace App\Features\Reminders\Services;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Reminders\Enums\NotificationType;
use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Models\Reminder;
use App\Features\Statuses\Enums\StatusKey;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

class AdminNotificationService
{
    /** How many days before a deal expires the admin is alerted, each once. The longest first. */
    private const array DEAL_EXPIRY_ALERT_DAYS = [30, 7];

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

    /**
     * Generates daily admin notifications for due follow-ups, due reminders, and expiring deals.
     * Running it many times never creates duplicates (createMissing).
     *
     * @return array{follow_up: int, reminder: int, deal_expiry: int}
     */
    public function generateDailyNotifications(): array
    {
        $followUps = [];
        $reminders = [];
        $dealExpiries = [];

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
            $followUps[] = [
                'dedupe_key' => "follow_up:{$client->client_id}:{$dueDate}",
                'type' => NotificationType::FollowUp,
                'client_id' => $client->client_id,
                'message' => "Follow-up due for {$client->full_name} ({$client->phone}).",
                'due_on' => $dueDate,
            ];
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
            $reminders[] = [
                'dedupe_key' => "reminder:{$reminder->reminder_id}:{$dueDate}",
                'type' => NotificationType::Reminder,
                'client_id' => $reminder->client_id,
                'reminder_id' => $reminder->reminder_id,
                'message' => "Reminder due for {$reminder->client->full_name}: {$reminder->title}",
                'due_on' => $dueDate,
            ];
        }

        // 3. Active (non-cancelled) deals close to their expiry: one alert 30 days before and another 7 days before.
        $expiringDeals = Deal::query()
            ->with(['lead.client', 'lead.service'])
            ->whereNotNull('expires_at')
            ->whereDate('expires_at', '>=', $today)
            ->whereDate('expires_at', '<=', $today->copy()->addDays(max(self::DEAL_EXPIRY_ALERT_DAYS)))
            ->whereDoesntHave('status', fn ($q) => $q->where('system_key', StatusKey::Cancelled))
            ->whereHas('lead.client', fn ($q) => $q
                ->whereNull('archived_at')
                ->whereDoesntHave('status', fn ($s) => $s->where('system_key', StatusKey::Blocked)))
            ->get();

        foreach ($expiringDeals as $deal) {
            $expiryDate = $deal->expires_at->toDateString();
            // The closest alert the deal has reached. With 5 days left it is only the 7 days one, never both at once, and
            // a day on which the check did not run is not missed.
            $alertDays = collect(self::DEAL_EXPIRY_ALERT_DAYS)
                ->filter(fn (int $days) => $expiryDate <= $today->copy()->addDays($days)->toDateString())
                ->min();
            $client = $deal->lead->client;
            $serviceName = $deal->lead->service->name ?? 'Service';
            $dealExpiries[] = [
                'dedupe_key' => "deal_expiry:{$deal->deal_id}:{$expiryDate}:{$alertDays}",
                'type' => NotificationType::DealExpiry,
                'client_id' => $client->client_id,
                'deal_id' => $deal->deal_id,
                'message' => "Deal #{$deal->deal_id} ({$serviceName}) for {$client->full_name} expires on {$expiryDate}.",
                'due_on' => $expiryDate,
            ];
        }

        return [
            'follow_up' => $this->createMissing($followUps),
            'reminder' => $this->createMissing($reminders),
            'deal_expiry' => $this->createMissing($dealExpiries),
        ];
    }

    /**
     * Saves the notifications that do not exist yet, and returns how many.
     *
     * @param  list<array<string, mixed>>  $notifications
     */
    private function createMissing(array $notifications): int
    {
        $created = 0;

        // In groups, so many due items need a few queries and not one for each.
        foreach (array_chunk($notifications, 500) as $group) {
            // Most were created by an earlier check, so they are asked for together and left out.
            $existingKeys = AdminNotification::query()
                ->whereIn('dedupe_key', array_column($group, 'dedupe_key'))
                ->pluck('dedupe_key')
                ->all();
            $missing = array_filter($group, fn (array $notification) => ! in_array($notification['dedupe_key'], $existingKeys, true));

            foreach ($missing as $notification) {
                // Looks for the key once more: another check may be running at the same moment.
                $created += (int) AdminNotification::firstOrCreate(
                    ['dedupe_key' => $notification['dedupe_key']],
                    $notification
                )->wasRecentlyCreated;
            }
        }

        return $created;
    }
}
