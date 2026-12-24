<?php

namespace App\Features\Reminders\Models;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Reminders\Enums\NotificationType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A notification the daily check creates for the admin.
 */
class AdminNotification extends Model
{
    protected $table = 'admin_notifications';

    protected $primaryKey = 'admin_notification_id';

    protected $fillable = [
        'type',
        'client_id',
        'reminder_id',
        'deal_id',
        'message',
        'due_on',
        'dedupe_key',
        'read_at',
    ];

    protected function casts(): array
    {
        return [
            'type' => NotificationType::class,
            'due_on' => 'date:Y-m-d',
            'read_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id', 'client_id');
    }

    public function reminder(): BelongsTo
    {
        return $this->belongsTo(Reminder::class, 'reminder_id', 'reminder_id');
    }

    public function deal(): BelongsTo
    {
        return $this->belongsTo(Deal::class, 'deal_id', 'deal_id');
    }
}
