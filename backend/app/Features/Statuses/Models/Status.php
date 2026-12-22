<?php

namespace App\Features\Statuses\Models;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\Statuses\Enums\StatusType;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A client, lead or deal status, such as Active, Blocked, Won or Lost.
 */
class Status extends Model
{
    protected $table = 'statuses';

    protected $primaryKey = 'status_id';

    protected $fillable = [
        'type',
        'name',
        'color',
        'system_key',
        'is_default',
    ];

    protected function casts(): array
    {
        return [
            'type' => StatusType::class,
            'system_key' => StatusKey::class,
            'is_default' => 'boolean',
        ];
    }

    public function clients(): HasMany
    {
        return $this->hasMany(Client::class, 'status_id', 'status_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'status_id', 'status_id');
    }

    public function deals(): HasMany
    {
        return $this->hasMany(Deal::class, 'status_id', 'status_id');
    }

    /**
     * The clients, leads or deals that have this status, depending on its type.
     */
    public function records(): HasMany
    {
        return match ($this->type) {
            StatusType::Client => $this->clients(),
            StatusType::Lead => $this->leads(),
            StatusType::Deal => $this->deals(),
        };
    }
}
