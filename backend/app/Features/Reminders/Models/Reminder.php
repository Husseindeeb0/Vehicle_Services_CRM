<?php

namespace App\Features\Reminders\Models;

use App\Features\Clients\Models\Client;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A reminder the admin sets for a client.
 */
class Reminder extends Model
{
    protected $table = 'reminders';

    protected $primaryKey = 'reminder_id';

    protected $fillable = [
        'client_id',
        'title',
        'note',
        'remind_at',
        'done_at',
    ];

    protected function casts(): array
    {
        return [
            'remind_at' => 'datetime',
            'done_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id', 'client_id');
    }
}
