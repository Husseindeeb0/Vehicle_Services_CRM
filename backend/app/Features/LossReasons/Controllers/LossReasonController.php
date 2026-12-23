<?php

namespace App\Features\LossReasons\Controllers;

use App\Features\LossReasons\DTOs\CreateLossReasonData;
use App\Features\LossReasons\DTOs\UpdateLossReasonData;
use App\Features\LossReasons\Models\LossReason;
use App\Features\LossReasons\Requests\IndexLossReasonRequest;
use App\Features\LossReasons\Requests\StoreLossReasonRequest;
use App\Features\LossReasons\Requests\UpdateLossReasonRequest;
use App\Features\LossReasons\Resources\LossReasonResource;
use App\Features\LossReasons\Services\LossReasonService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;

class LossReasonController
{
    public function __construct(
        private readonly LossReasonService $lossReasonService,
    ) {}

    public function index(IndexLossReasonRequest $request): AnonymousResourceCollection
    {
        return LossReasonResource::collection(
            $this->lossReasonService->getLossReasons($request->search(), $request->serviceId(), $request->isActive()),
        );
    }

    public function store(StoreLossReasonRequest $request): JsonResponse
    {
        $lossReason = $this->lossReasonService->createLossReason(CreateLossReasonData::fromRequest($request));

        return (new LossReasonResource($lossReason))->response()->setStatusCode(201);
    }

    public function update(UpdateLossReasonRequest $request, LossReason $lossReason): LossReasonResource
    {
        return new LossReasonResource($this->lossReasonService->updateLossReason($lossReason, UpdateLossReasonData::fromRequest($request)));
    }

    public function destroy(LossReason $lossReason): Response
    {
        $this->lossReasonService->deleteLossReason($lossReason);

        return response()->noContent();
    }
}
