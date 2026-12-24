<?php

namespace App\Features\Reports\Services;

use App\Features\Clients\Models\Client;
use App\Features\ServiceCatalog\Models\Service;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * The report of one client. Their deals and leads come from the normal lists (?client_id=).
 */
class ClientReportService
{
    public function __construct(
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns one page of the services this client asked for, by name. Each has the number of all its leads and deals, and
     * when the last one was added, counted in the database and not from the pages on the screen.
     *
     * @return LengthAwarePaginator<int, Service>
     */
    public function getServices(Client $client, ?string $search, ?int $serviceId): LengthAwarePaginator
    {
        $ofClient = fn (Builder $query) => $query->where('client_id', $client->client_id);

        return $this->paginationService->paginate(
            Service::query()
                ->select(['service_id', 'name'])
                ->whereHas('leads', $ofClient)
                ->withCount([
                    'leads' => $ofClient,
                    // Every deal comes from one lead, so these are the client's deals.
                    'leads as deals_count' => fn (Builder $query) => $ofClient($query)->has('deal'),
                ])
                ->withMax(['leads as last_lead_at' => $ofClient], 'created_at')
                ->withMax(['deals as last_deal_at' => $ofClient], 'deals.created_at')
                ->when($search !== null, fn ($query) => $query->where('name', 'like', '%'.$search.'%'))
                ->when($serviceId !== null, fn ($query) => $query->where('service_id', $serviceId))
                ->orderBy('name')
        );
    }
}
