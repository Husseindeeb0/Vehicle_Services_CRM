<?php

namespace App\Features\Reports\Controllers;

use App\Features\Clients\Models\Client;
use App\Features\Reports\Requests\ClientServicesRequest;
use App\Features\Reports\Resources\ClientServiceResource;
use App\Features\Reports\Services\ClientReportService;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ClientReportController
{
    public function __construct(
        private readonly ClientReportService $clientReportService,
    ) {}

    public function services(ClientServicesRequest $request, Client $client): AnonymousResourceCollection
    {
        return ClientServiceResource::collection($this->clientReportService->getServices($client, $request->search(), $request->serviceId()));
    }

    /**
     * All clients. Only the search of the request is used: the file has every page.
     */
    public function exportAll(PaginatedRequest $request): BinaryFileResponse
    {
        return $this->download($this->clientReportService->createClientsExcelFile($request->search()), 'clients-report');
    }

    public function export(Client $client): BinaryFileResponse
    {
        return $this->download($this->clientReportService->createClientExcelFile($client), "client-{$client->client_id}-report");
    }

    private function download(string $path, string $name): BinaryFileResponse
    {
        return response()->download($path, $name.'-'.today()->toDateString().'.xlsx')->deleteFileAfterSend();
    }
}
