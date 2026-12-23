<?php

namespace App\Features\Deals\Controllers;

use App\Features\Deals\DTOs\UpdateDealData;
use App\Features\Deals\Models\Deal;
use App\Features\Deals\Requests\IndexDealRequest;
use App\Features\Deals\Requests\UpdateDealRequest;
use App\Features\Deals\Resources\DealResource;
use App\Features\Deals\Services\DealService;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

class DealController
{
    public function __construct(
        private readonly DealService $dealService,
    ) {}

    public function index(IndexDealRequest $request): AnonymousResourceCollection
    {
        return DealResource::collection($this->dealService->getDeals(
            search: $request->search(),
            clientId: $request->clientId(),
            serviceId: $request->serviceId(),
            statusId: $request->statusId(),
            isInvoiceSent: $request->isInvoiceSent(),
        ));
    }

    public function show(Deal $deal): DealResource
    {
        return new DealResource($this->dealService->getDeal($deal));
    }

    public function update(UpdateDealRequest $request, Deal $deal): DealResource
    {
        return new DealResource($this->dealService->updateDeal($deal, UpdateDealData::fromRequest($request)));
    }
}
