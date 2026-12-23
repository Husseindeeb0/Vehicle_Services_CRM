<?php

namespace App\Features\ServiceCatalog\Controllers;

use App\Features\ServiceCatalog\DTOs\Services\CreateServiceData;
use App\Features\ServiceCatalog\DTOs\Services\UpdateServiceData;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Requests\IndexServiceRequest;
use App\Features\ServiceCatalog\Requests\StoreServiceRequest;
use App\Features\ServiceCatalog\Requests\UpdateServiceRequest;
use App\Features\ServiceCatalog\Resources\Services\ServiceResource;
use App\Features\ServiceCatalog\Services\ServiceCatalogService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

/**
 * Services together with their sub-services, which are always sent and saved inside their service.
 */
class ServiceController
{
    public function __construct(
        private readonly ServiceCatalogService $serviceCatalogService,
    ) {}

    public function index(IndexServiceRequest $request): AnonymousResourceCollection
    {
        return ServiceResource::collection($this->serviceCatalogService->getServices($request->search(), $request->isActive()));
    }

    public function show(Service $service): ServiceResource
    {
        return new ServiceResource($this->serviceCatalogService->getService($service));
    }

    public function store(StoreServiceRequest $request): JsonResponse
    {
        $service = $this->serviceCatalogService->createService(CreateServiceData::fromRequest($request));

        return (new ServiceResource($service))->response()->setStatusCode(201);
    }

    public function update(UpdateServiceRequest $request, Service $service): ServiceResource
    {
        return new ServiceResource($this->serviceCatalogService->updateService($service, UpdateServiceData::fromRequest($request)));
    }

    public function destroy(Service $service): Response
    {
        $this->serviceCatalogService->deleteService($service);

        return response()->noContent();
    }
}
