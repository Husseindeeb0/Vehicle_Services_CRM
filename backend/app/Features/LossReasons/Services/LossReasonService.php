<?php

namespace App\Features\LossReasons\Services;

use App\Features\LossReasons\DTOs\CreateLossReasonData;
use App\Features\LossReasons\DTOs\UpdateLossReasonData;
use App\Features\LossReasons\Models\LossReason;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Str;

/**
 * The reasons an admin can choose when a lead is lost. A reason is for one service, or for all of them.
 */
class LossReasonService
{
    public function __construct(
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns one page of reasons, by name. With a service: the reasons that fit it, so its own and the general ones.
     *
     * @return LengthAwarePaginator<int, LossReason>
     */
    public function getLossReasons(?string $search, ?int $serviceId, ?bool $isActive): LengthAwarePaginator
    {
        $query = LossReason::query()
            // Loaded together, so the list does not run one query for each reason (N+1).
            ->with('service:service_id,name')
            ->when($search !== null, fn ($query) => $query->where('name', 'like', '%'.$search.'%'))
            // The two conditions are grouped, or the "or" would also cancel the other filters.
            ->when($serviceId !== null, fn ($query) => $query->where(
                fn ($query) => $query->where('service_id', $serviceId)->orWhereNull('service_id'),
            ))
            ->when($isActive !== null, fn ($query) => $query->where('is_active', $isActive))
            ->orderBy('name');

        return $this->paginationService->paginate($query);
    }

    /**
     * Adds a reason. Refused when its name is already used for the same service or for all services.
     */
    public function createLossReason(CreateLossReasonData $data): LossReason
    {
        $lossReason = new LossReason([
            'name' => $data->name,
            'service_id' => $data->serviceId,
            'is_active' => $data->isActive,
        ]);

        $this->refuseSameName($lossReason);
        $lossReason->save();

        return $lossReason->load('service:service_id,name');
    }

    /**
     * Changes the name, the service, or makes the reason active or inactive. Only what was sent changes.
     * Refused when the name is taken, and when the service of a used reason changes.
     *
     * A new name also shows on old leads, because they point to the reason. Deactivating only stops newly lost leads
     * from using it: old ones keep it.
     */
    public function updateLossReason(LossReason $lossReason, UpdateLossReasonData $data): LossReason
    {
        // Set in memory only, to see what would really change. Nothing is saved before the checks below.
        $lossReason->fill($data->fields);

        // With another service, the leads that already use this reason would show one that does not fit them.
        if ($lossReason->isDirty('service_id')) {
            $leads = $lossReason->leads()->count();
            if ($leads > 0) {
                abort(409, "\"{$lossReason->getOriginal('name')}\" is used by {$leads} ".Str::plural('lead', $leads).', so its service cannot be changed. Add a new reason instead.');
            }
        }

        // The new service can already have this name, so a changed service is checked too, not only a changed name.
        if ($lossReason->isDirty(['name', 'service_id'])) {
            $this->refuseSameName($lossReason);
        }

        $lossReason->save();

        return $lossReason->load('service:service_id,name');
    }

    /**
     * Deletes a reason that no lead uses. Refused otherwise, because the lead must keep why it was lost.
     */
    public function deleteLossReason(LossReason $lossReason): void
    {
        $leads = $lossReason->leads()->count();
        if ($leads > 0) {
            abort(409, "\"{$lossReason->name}\" is used by {$leads} ".Str::plural('lead', $leads).', so it cannot be deleted. You can deactivate it instead.');
        }

        $lossReason->delete();
    }

    /**
     * Refuses a name that would show twice in the dropdown of a lost lead. Two different services can have the same
     * name, but a general reason shows for every service, so its name must be free everywhere.
     */
    private function refuseSameName(LossReason $lossReason): void
    {
        $serviceId = $lossReason->service_id;

        $same = LossReason::query()
            ->with('service:service_id,name')
            ->where('name', $lossReason->name)
            // A reason of one service only meets the reasons of that service and the general ones.
            ->when($serviceId !== null, fn ($query) => $query->where(
                fn ($query) => $query->where('service_id', $serviceId)->orWhereNull('service_id'),
            ))
            // An existing reason is never compared with itself.
            ->when($lossReason->exists, fn ($query) => $query->whereKeyNot($lossReason->getKey()))
            ->first();

        if ($same !== null) {
            $where = $same->service === null ? 'all services' : "the service \"{$same->service->name}\"";
            // It can be hidden from the dropdown, so say how to use it again instead of adding it twice.
            $hint = $same->is_active ? '' : ' It is inactive: you can activate it again.';

            abort(409, "The reason \"{$same->name}\" already exists for {$where}.{$hint}");
        }
    }
}
