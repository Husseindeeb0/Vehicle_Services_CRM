<?php

namespace App\Features\ServiceCatalog\Models;

use App\Features\Leads\Models\Lead;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * An optional type inside a service, such as Compulsory Insurance.
 */
class SubService extends Model
{
    protected $table = 'sub_services';

    protected $primaryKey = 'sub_service_id';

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
        return $this->hasMany(Lead::class, 'sub_service_id', 'sub_service_id');
    }
}
