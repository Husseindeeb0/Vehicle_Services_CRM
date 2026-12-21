<?php

namespace App\Features\LossReasons\Models;

use App\Features\Leads\Models\Lead;
use App\Features\ServiceCatalog\Models\Service;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A reason chosen when a lead is lost. Without a service, it fits every service.
 */
class LossReason extends Model
{
    protected $table = 'loss_reasons';

    protected $primaryKey = 'loss_reason_id';

    protected $fillable = [
        'service_id',
        'name',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id', 'service_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'loss_reason_id', 'loss_reason_id');
    }
}
