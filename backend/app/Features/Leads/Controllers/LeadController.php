<?php

namespace App\Features\Leads\Controllers;

use App\Features\Leads\DTOs\CreateLeadData;
use App\Features\Leads\DTOs\UpdateLeadData;
use App\Features\Leads\Models\Lead;
use App\Features\Leads\Requests\IndexLeadRequest;
use App\Features\Leads\Requests\StoreLeadRequest;
use App\Features\Leads\Requests\UpdateLeadRequest;
use App\Features\Leads\Resources\LeadResource;
use App\Features\Leads\Services\LeadService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class LeadController
{
    public function __construct(
        private readonly LeadService $leadService,
    ) {}

    public function index(IndexLeadRequest $request): AnonymousResourceCollection
    {
        return LeadResource::collection($this->leadService->getLeads(
            search: $request->search(),
            clientId: $request->clientId(),
            serviceId: $request->serviceId(),
            statusId: $request->statusId(),
            isOpen: $request->isOpen(),
            onlyOverdue: $request->onlyOverdue(),
        ));
    }

    public function show(Lead $lead): LeadResource
    {
        return new LeadResource($this->leadService->getLead($lead));
    }

    public function store(StoreLeadRequest $request): JsonResponse
    {
        $lead = $this->leadService->createLead(CreateLeadData::fromRequest($request));

        return (new LeadResource($lead))->response()->setStatusCode(201);
    }

    public function update(UpdateLeadRequest $request, Lead $lead): LeadResource
    {
        return new LeadResource($this->leadService->updateLead($lead, UpdateLeadData::fromRequest($request)));
    }

    /**
     * Turns the lead into a deal. The answer is the lead, now won, with its new deal_id.
     */
    public function convert(Lead $lead): LeadResource
    {
        return new LeadResource($this->leadService->convertLead($lead));
    }

    public function destroy(Lead $lead): Response
    {
        $this->leadService->deleteLead($lead);

        return response()->noContent();
    }
}
