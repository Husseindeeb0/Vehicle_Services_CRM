<?php

namespace App\Features\Deals\Models;

use App\Features\Leads\Models\Lead;
use App\Features\Statuses\Models\Status;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * An accepted lead: its status, invoice and expiry date. The client, vehicle and service come from the lead.
 */
class Deal extends Model
{
    protected $table = 'deals';

    protected $primaryKey = 'deal_id';

    protected $fillable = [
        'lead_id',
        'status_id',
        'amount',
        'invoice_sent_at',
        'expires_at',
        'cancel_reason',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'invoice_sent_at' => 'datetime',
            'expires_at' => 'date',
        ];
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id', 'lead_id');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'status_id', 'status_id');
    }
}
