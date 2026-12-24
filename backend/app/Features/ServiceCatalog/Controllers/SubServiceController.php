<?php

namespace App\Features\ServiceCatalog\Controllers;

use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Requests\IndexServiceRequest;
use App\Features\ServiceCatalog\Resources\SubServices\SubServiceResource;
use App\Features\ServiceCatalog\Services\SubServiceService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Only lists the sub-services of one service, for the dropdown. They are saved through ServiceController.
 */
class SubServiceController
{
    public function __construct(
        private readonly SubServiceService $subServiceService,
    ) {}

    /**
     * The filters are the same as for services: page, search and is_active.
     */
    public function index(IndexServiceRequest $request, Service $service): AnonymousResourceCollection
    {
        return SubServiceResource::collection($this->subServiceService->getSubServices($service, $request->search(), $request->isActive()));
    }
}
