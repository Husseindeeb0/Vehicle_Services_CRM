<?php

namespace App\Features\Reports\Controllers;

use App\Features\Clients\Models\Client;
use App\Features\Reports\Requests\ClientServicesRequest;
use App\Features\Reports\Resources\ClientServiceResource;
use App\Features\Reports\Services\ClientReportService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class ClientReportController
{
    public function __construct(
        private readonly ClientReportService $clientReportService,
    ) {}

    public function services(ClientServicesRequest $request, Client $client): AnonymousResourceCollection
    {
        return ClientServiceResource::collection($this->clientReportService->getServices($client, $request->search(), $request->serviceId()));
    }
}
