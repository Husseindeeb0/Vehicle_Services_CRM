<?php

namespace App\Features\ServiceCatalog\Services;

use App\Features\ServiceCatalog\DTOs\Services\CreateServiceData;
use App\Features\ServiceCatalog\DTOs\Services\UpdateServiceData;
use App\Features\ServiceCatalog\Models\Service;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * The services the office offers. Their sub-services are saved with them, through SubServiceService.
 */
class ServiceCatalogService
{
    public function __construct(
        private readonly SubServiceService $subServiceService,
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns one page of services with their sub-services, by name. Can be searched and filtered by active.
     *
     * @return LengthAwarePaginator<int, Service>
     */
    public function getServices(?string $search, ?bool $isActive): LengthAwarePaginator
    {
        $query = Service::query()
            // Loaded together, so the list does not run one query for each service (N+1).
            ->with('subServices')
            ->when($search !== null, fn ($query) => $query->where('name', 'like', '%'.$search.'%'))
            ->when($isActive !== null, fn ($query) => $query->where('is_active', $isActive))
            ->orderBy('name');

        return $this->paginationService->paginate($query);
    }

    /**
     * Returns one service with its sub-services, inactive ones included. The lead form uses it to offer them.
     */
    public function getService(Service $service): Service
    {
        return $service->load('subServices');
    }

    /**
     * Adds a service together with its sub-services, if it has any.
     */
    public function createService(CreateServiceData $data): Service
    {
        // A transaction, so a service is never saved with only some of its sub-services.
        return DB::transaction(function () use ($data) {
            $service = Service::create([
                'name' => $data->name,
                'description' => $data->description,
                'is_active' => $data->isActive,
            ]);

            $this->subServiceService->saveSubServices($service, $data->subServices);

            return $service->load('subServices');
        });
    }

    /**
     * Changes the service, and its sub-services when their list was sent. Only what was sent changes.
     *
     * A new name also shows on old leads and deals, because they point to the service. Deactivating only stops new
     * leads from using it: old leads and deals keep it, and its sub-services are not changed.
     */
    public function updateService(Service $service, UpdateServiceData $data): Service
    {
        // All or nothing: a refused sub-service also undoes the changes to the service.
        return DB::transaction(function () use ($service, $data) {
            $service->fill($data->fields)->save();

            // Null means the list was not sent. An empty list was sent, and removes all of them.
            if ($data->subServices !== null) {
                $this->subServiceService->saveSubServices($service, $data->subServices);
            }

            return $service->load('subServices');
        });
    }

    /**
     * Deletes a service that nothing uses, with its sub-services (the database removes them).
     * Refused while a lead or a loss reason uses it.
     */
    public function deleteService(Service $service): void
    {
        // Leads must keep the service they were for. This also covers deals, because every deal has a lead.
        $leads = $service->leads()->count();
        if ($leads > 0) {
            abort(409, "\"{$service->name}\" is used by {$leads} ".Str::plural('lead', $leads).', so it cannot be deleted. You can deactivate it instead.');
        }

        // Without this check, the database would refuse with an error the admin cannot understand.
        $reasons = $service->lossReasons()->count();
        if ($reasons > 0) {
            abort(409, "\"{$service->name}\" is linked to {$reasons} loss ".Str::plural('reason', $reasons).', so it cannot be deleted. Change or delete them first, or deactivate the service instead.');
        }

        $service->delete();
    }
}
