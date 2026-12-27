<?php

namespace App\Features\Clients\Models;

use App\Features\Leads\Models\Lead;
use App\Features\Reminders\Models\AdminNotification;
use App\Features\Reminders\Models\Reminder;
use App\Features\Statuses\Models\Status;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A car owner the office works with. Archived when no longer needed; deleted only when added by mistake.
 */
class Client extends Model
{
    protected $table = 'clients';

    protected $primaryKey = 'client_id';

    protected $fillable = [
        'full_name',
        'phone',
        'email',
        'address',
        'status_id',
        'follow_up_date',
        'welcome_sent_at',
        'archived_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'follow_up_date' => 'date:Y-m-d',
            'welcome_sent_at' => 'datetime',
            'archived_at' => 'datetime',
        ];
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'status_id', 'status_id');
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(Vehicle::class, 'client_id', 'client_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'client_id', 'client_id');
    }

    public function reminders(): HasMany
    {
        return $this->hasMany(Reminder::class, 'client_id', 'client_id');
    }

    public function notifications(): HasMany
    {
        return $this->hasMany(AdminNotification::class, 'client_id', 'client_id');
    }

    public function whatsappMessages(): HasMany
    {
        return $this->hasMany(WhatsAppMessage::class, 'client_id', 'client_id');
    }
}
