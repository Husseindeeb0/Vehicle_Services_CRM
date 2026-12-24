<?php

namespace App\Features\ServiceCatalog\Services;

use App\Features\ServiceCatalog\DTOs\SubServices\SubServiceData;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Models\SubService;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Support\Str;

/**
 * The sub-services of one service. They are saved only through ServiceCatalogService, together with their service.
 */
class SubServiceService
{
    public function __construct(
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns one page of a service's sub-services, by name. Can be searched and filtered by active. The dropdown of the
     * lead form asks for the next page while scrolling.
     *
     * @return LengthAwarePaginator<int, SubService>
     */
    public function getSubServices(Service $service, ?string $search, ?bool $isActive): LengthAwarePaginator
    {
        $query = $service->subServices()->getQuery()
            ->when($search !== null, fn ($query) => $query->where('name', 'like', '%'.$search.'%'))
            ->when($isActive !== null, fn ($query) => $query->where('is_active', $isActive))
            // reorder: the relation may already have an order of its own.
            ->reorder('name');

        return $this->paginationService->paginate($query);
    }

    /**
     * Makes the service's sub-services match the list: removes the missing ones, edits those with an ID and adds the
     * others. Refused when a removed one is used by a lead. The caller must run it in a transaction.
     *
     * @param  list<SubServiceData>  $items
     */
    public function saveSubServices(Service $service, array $items): void
    {
        $existing = $service->subServices()->get()->keyBy('sub_service_id');

        // 1. Remove first, so a removed name is free for another one.
        $keptIds = array_filter(array_map(fn (SubServiceData $item) => $item->subServiceId, $items));
        foreach ($existing->except($keptIds) as $subService) {
            $this->deleteSubService($subService);
        }

        // 2. Names are unique in the database too. Give the renamed ones a temporary name first, so two of them can
        //    swap names without being refused halfway.
        foreach ($items as $item) {
            if ($item->subServiceId !== null && $existing[$item->subServiceId]->name !== $item->name) {
                $existing[$item->subServiceId]->update(['name' => '~'.$item->subServiceId]);
            }
        }

        try {
            // 3. Edit the ones with an ID, add the others.
            foreach ($items as $item) {
                if ($item->subServiceId === null) {
                    $service->subServices()->create(['name' => $item->name, 'is_active' => $item->isActive ?? true]);
                } else {
                    $subService = $existing[$item->subServiceId];
                    // Not sent: it stays active or inactive as it was.
                    $subService->update(['name' => $item->name, 'is_active' => $item->isActive ?? $subService->is_active]);
                }
            }
        } catch (UniqueConstraintViolationException) {
            // Validation already refuses equal names, but MySQL also sees "Mecanique" and "Mécanique" as equal.
            abort(409, 'Two sub-services have almost the same name. Please make the names different.');
        }
    }

    /**
     * Deletes one sub-service. Refused while a lead uses it, because the lead must keep it.
     */
    private function deleteSubService(SubService $subService): void
    {
        $leads = $subService->leads()->count();
        if ($leads > 0) {
            abort(409, "\"{$subService->name}\" is used by {$leads} ".Str::plural('lead', $leads).', so it cannot be removed. You can deactivate it instead.');
        }

        $subService->delete();
    }
}
