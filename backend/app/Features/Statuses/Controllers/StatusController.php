<?php

namespace App\Features\Statuses\Controllers;

use App\Features\Statuses\DTOs\CreateStatusData;
use App\Features\Statuses\DTOs\DeleteStatusData;
use App\Features\Statuses\DTOs\UpdateStatusData;
use App\Features\Statuses\Models\Status;
use App\Features\Statuses\Requests\DeleteStatusRequest;
use App\Features\Statuses\Requests\IndexStatusRequest;
use App\Features\Statuses\Requests\StoreStatusRequest;
use App\Features\Statuses\Requests\UpdateStatusRequest;
use App\Features\Statuses\Resources\StatusRecordResource;
use App\Features\Statuses\Resources\StatusResource;
use App\Features\Statuses\Services\StatusService;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class StatusController
{
    public function __construct(
        private readonly StatusService $statusService,
    ) {}

    public function index(IndexStatusRequest $request): AnonymousResourceCollection
    {
        return StatusResource::collection($this->statusService->getStatuses($request->type()));
    }

    /**
     * The clients, leads or deals that have this status, to choose their new one before deleting it.
     */
    public function records(PaginatedRequest $request, Status $status): AnonymousResourceCollection
    {
        return StatusRecordResource::collection($this->statusService->getStatusRecords($status, $request->search()));
    }

    public function store(StoreStatusRequest $request): JsonResponse
    {
        $status = $this->statusService->createStatus(CreateStatusData::fromRequest($request));

        return (new StatusResource($status))->response()->setStatusCode(201);
    }

    public function update(UpdateStatusRequest $request, Status $status): StatusResource
    {
        return new StatusResource($this->statusService->updateStatus($status, UpdateStatusData::fromRequest($request)));
    }

    public function destroy(DeleteStatusRequest $request, Status $status): Response
    {
        $this->statusService->deleteStatus($status, DeleteStatusData::fromRequest($request));

        return response()->noContent();
    }
}
