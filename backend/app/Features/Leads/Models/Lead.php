<?php

namespace App\Features\Leads\Models;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\LossReasons\Models\LossReason;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Models\SubService;
use App\Features\Statuses\Models\Status;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use Illuminate\Database\Eloquent\Attributes\Scope;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

/**
 * A client's interest in one service, before it becomes a deal.
 */
class Lead extends Model
{
    protected $table = 'leads';

    protected $primaryKey = 'lead_id';

    protected $fillable = [
        'client_id',
        'vehicle_id',
        'service_id',
        'sub_service_id',
        'status_id',
        'amount',
        'due_date',
        'loss_reason_id',
        'closed_at',
        'notes',
    ];

    protected function casts(): array
    {
        return [
            'amount' => 'decimal:2',
            'due_date' => 'date',
            'closed_at' => 'datetime',
        ];
    }

    /**
     * Leads whose client's name, phone or plate number contains the text. Also used to search deals.
     *
     * @param  Builder<Lead>  $query
     */
    #[Scope]
    protected function matching(Builder $query, string $search): void
    {
        // Grouped, or the "or" would also cancel the other filters of the list.
        $query->where(fn (Builder $query) => $query
            ->whereRelation('client', 'full_name', 'like', '%'.$search.'%')
            ->orWhereRelation('client', 'phone', 'like', '%'.$search.'%')
            ->orWhereRelation('vehicle', 'plate_number', 'like', '%'.$search.'%'));
    }

    /**
     * Leads the client can still get a message about: open ones, and converted ones whose deal is active.
     *
     * @param  Builder<Lead>  $query
     */
    #[Scope]
    protected function openOrWithActiveDeal(Builder $query): void
    {
        // Grouped, or the "or" would also cancel the other filters.
        $query->where(fn (Builder $query) => $query
            ->whereNull('closed_at')
            ->orWhereHas('deal', fn (Builder $query) => $query->active()));
    }

    /**
     * Late: still open after its due date. Only shown to the admin; nothing changes by itself.
     */
    public function isOverdue(): bool
    {
        return $this->closed_at === null && $this->due_date !== null && $this->due_date->isBefore(today());
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id', 'client_id');
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class, 'vehicle_id', 'vehicle_id');
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(Service::class, 'service_id', 'service_id');
    }

    public function subService(): BelongsTo
    {
        return $this->belongsTo(SubService::class, 'sub_service_id', 'sub_service_id');
    }

    public function status(): BelongsTo
    {
        return $this->belongsTo(Status::class, 'status_id', 'status_id');
    }

    public function lossReason(): BelongsTo
    {
        return $this->belongsTo(LossReason::class, 'loss_reason_id', 'loss_reason_id');
    }

    public function deal(): HasOne
    {
        return $this->hasOne(Deal::class, 'lead_id', 'lead_id');
    }

    public function whatsappMessages(): HasMany
    {
        return $this->hasMany(WhatsAppMessage::class, 'lead_id', 'lead_id');
    }
}
