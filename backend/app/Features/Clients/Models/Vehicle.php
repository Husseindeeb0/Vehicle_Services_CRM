<?php

namespace App\Features\Clients\Models;

use App\Features\Leads\Models\Lead;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * A client's vehicle, found by its plate number.
 */
class Vehicle extends Model
{
    protected $table = 'vehicles';

    protected $primaryKey = 'vehicle_id';

    protected $fillable = [
        'client_id',
        'plate_code',
        'plate_number',
        'make',
        'model',
        'year',
        'color',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'year' => 'integer',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id', 'client_id');
    }

    public function leads(): HasMany
    {
        return $this->hasMany(Lead::class, 'vehicle_id', 'vehicle_id');
    }
}
