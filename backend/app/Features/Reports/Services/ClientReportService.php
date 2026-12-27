<?php

namespace App\Features\Reports\Services;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Clients\Services\ClientService;
use App\Features\Leads\Models\Lead;
use App\Features\Reports\DTOs\DealReportFilters;
use App\Features\Reports\DTOs\ExcelSheet;
use App\Features\ServiceCatalog\Models\Service;
use App\Shared\Pagination\PaginationService;
use DateTimeInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Carbon;

/**
 * The report of all clients and of one client. On the screen, the clients, deals and leads come from their normal lists.
 */
class ClientReportService
{
    public function __construct(
        private readonly PaginationService $paginationService,
        private readonly ExcelService $excelService,
        private readonly ClientService $clientService,
        private readonly DealReportService $dealReportService,
    ) {}

    /**
     * Returns one page of the services this client asked for, by name.
     *
     * @return LengthAwarePaginator<int, Service>
     */
    public function getServices(Client $client, ?string $search, ?int $serviceId): LengthAwarePaginator
    {
        return $this->paginationService->paginate($this->getServicesOf($client, $search, $serviceId));
    }

    /**
     * Writes all clients that match the search, not only one page, to a temporary Excel file and returns its path. Archived
     * clients are left out, as on the screen.
     */
    public function createClientsExcelFile(?string $search): string
    {
        return $this->excelService->createFile([
            $this->getClientsSheet('Clients', $this->clientService->filter(search: $search)),
        ]);
    }

    /**
     * Writes everything about one client to a temporary Excel file and returns its path: their details, vehicles, deals,
     * leads and services, each in its own sheet.
     */
    public function createClientExcelFile(Client $client): string
    {
        return $this->excelService->createFile([
            $this->getClientsSheet('Client', Client::query()->whereKey($client->client_id)),
            $this->getVehiclesSheet($client),
            $this->dealReportService->getExcelSheet(new DealReportFilters(clientId: $client->client_id)),
            $this->getLeadsSheet($client),
            $this->getServicesSheet($client),
        ]);
    }

    /**
     * The services this client asked for. Each has the number of all its leads and deals, and when the last one was added,
     * counted in the database and not from the pages on the screen.
     *
     * @return Builder<Service>
     */
    private function getServicesOf(Client $client, ?string $search = null, ?int $serviceId = null): Builder
    {
        $ofClient = fn (Builder $query) => $query->where('client_id', $client->client_id);

        return Service::query()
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
            ->orderBy('name');
    }

    /**
     * One row for each client, newest first.
     *
     * @param  Builder<Client>  $clients
     */
    private function getClientsSheet(string $name, Builder $clients): ExcelSheet
    {
        $rows = $clients
            ->with(['status:status_id,name', 'vehicles'])
            // Counted in the database. Every deal comes from one lead.
            ->withCount(['leads', 'leads as deals_count' => fn (Builder $query) => $query->has('deal')])
            // Read in groups of 500 while the file is written, so many clients do not fill the memory.
            ->lazyByIdDesc(500, 'client_id')
            ->map(fn (Client $client) => [
                $client->client_id,
                $client->full_name,
                // Text, so Excel does not show a long phone number as 9.61E+10.
                $client->phone,
                $client->email,
                $client->address,
                $client->status->name,
                $client->vehicles->map($this->describeVehicle(...))->implode(', '),
                $client->follow_up_date,
                $client->leads_count,
                $client->deals_count,
                $client->created_at,
                $client->notes,
            ]);

        return new ExcelSheet($name, [
            'Client' => 8,
            'Full name' => 24,
            'Phone' => 16,
            'Email' => 26,
            'Address' => 30,
            'Status' => 14,
            'Vehicles' => 40,
            'Follow-up date' => 15,
            'Leads' => 8,
            'Deals' => 8,
            'Added on' => 12,
            'Notes' => 40,
        ], $rows);
    }

    private function getVehiclesSheet(Client $client): ExcelSheet
    {
        $rows = $client->vehicles()->orderBy('vehicle_id')->get()->map(fn (Vehicle $vehicle) => [
            $this->formatPlate($vehicle),
            $vehicle->make,
            $vehicle->model,
            $vehicle->year,
            $vehicle->color,
            $vehicle->notes,
        ]);

        return new ExcelSheet('Vehicles', ['Plate' => 12, 'Make' => 14, 'Model' => 14, 'Year' => 8, 'Color' => 12, 'Notes' => 40], $rows);
    }

    /**
     * All leads of the client, newest first.
     */
    private function getLeadsSheet(Client $client): ExcelSheet
    {
        $rows = $client->leads()->getQuery()
            ->with([
                'vehicle:vehicle_id,plate_code,plate_number',
                'service:service_id,name',
                'subService:sub_service_id,name',
                'status:status_id,name',
                'lossReason:loss_reason_id,name',
            ])
            ->lazyByIdDesc(500, 'lead_id')
            ->map($this->getLeadRow(...));

        return new ExcelSheet('Leads', [
            'Lead' => 8,
            'Lead date' => 12,
            'Service' => 22,
            'Sub-service' => 20,
            'Plate' => 12,
            'Status' => 20,
            'Loss reason' => 30,
            'Amount' => 14,
            'Due date' => 12,
            'Closed on' => 12,
            'Notes' => 40,
        ], $rows);
    }

    /**
     * One row of the leads, in the order of the columns above.
     *
     * @return list<DateTimeInterface|float|int|string|null>
     */
    private function getLeadRow(Lead $lead): array
    {
        return [
            $lead->lead_id,
            $lead->created_at,
            $lead->service->name,
            $lead->subService?->name,
            $lead->vehicle === null ? null : $this->formatPlate($lead->vehicle),
            $lead->status->name,
            $lead->lossReason?->name,
            // Empty stays empty: no amount is not the same as zero.
            $lead->amount === null ? null : (float) $lead->amount,
            $lead->due_date,
            $lead->closed_at,
            $lead->notes,
        ];
    }

    private function getServicesSheet(Client $client): ExcelSheet
    {
        $rows = $this->getServicesOf($client)->get()->map(fn (Service $service) => [
            $service->name,
            $service->leads_count,
            $service->deals_count,
            // The newest lead or deal.
            Carbon::parse(max($service->last_lead_at, $service->last_deal_at)),
        ]);

        return new ExcelSheet('Services', ['Service' => 26, 'Leads' => 8, 'Deals' => 8, 'Last activity' => 14], $rows);
    }

    /**
     * "B 123456 Kia Rio". The make and model are optional.
     */
    private function describeVehicle(Vehicle $vehicle): string
    {
        return implode(' ', array_filter([$this->formatPlate($vehicle), $vehicle->make, $vehicle->model]));
    }

    /**
     * "B 123456". The letter is optional.
     */
    private function formatPlate(Vehicle $vehicle): string
    {
        return trim("{$vehicle->plate_code} {$vehicle->plate_number}");
    }
}
