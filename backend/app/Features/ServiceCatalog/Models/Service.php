<?php

namespace App\Features\ServiceCatalog\Models;

use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasManyThrough;

/**
 * A service the office offers, such as Insurance or Mecanique.
 */
class Service extends Model
{
    protected $table = 'services';

    protected $primaryKey = 'service_id';

    protected $fillable = [
        'name',
        'description',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'is_active' => 'boolean',
        ];
    }

    /**
     * In the order they were added.
     */
    public function subServices(): HasMany
    {
        return $this->hasMany(SubService::class, 'service_id', 'service_id')->orderBy('sub_service_id');
    }

    public function lossReasons(): HasMany
    {
        return $this->hasMany(LossReason::class, 'service_id', 'service_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'service_id', 'service_id');
    }

    /**
     * The service of a deal is saved on its lead.
     */
    public function deals(): HasManyThrough
    {
        return $this->hasManyThrough(Deal::class, Lead::class, 'service_id', 'lead_id', 'service_id', 'lead_id');
    }
}
