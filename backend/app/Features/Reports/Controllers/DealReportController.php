<?php

namespace App\Features\Reports\Controllers;

use App\Features\Reports\DTOs\DealReportFilters;
use App\Features\Reports\Requests\DealReportRequest;
use App\Features\Reports\Resources\DealReportResource;
use App\Features\Reports\Services\DealReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class DealReportController
{
    public function __construct(
        private readonly DealReportService $dealReportService,
    ) {}

    public function index(DealReportRequest $request): AnonymousResourceCollection
    {
        return DealReportResource::collection($this->dealReportService->getDeals(DealReportFilters::fromRequest($request)));
    }

    public function summary(DealReportRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->dealReportService->getSummary(DealReportFilters::fromRequest($request))]);
    }

    public function export(DealReportRequest $request): BinaryFileResponse
    {
        $path = $this->dealReportService->createExcelFile(DealReportFilters::fromRequest($request));

        return response()
            ->download($path, 'deals-report-'.today()->toDateString().'.xlsx')
            ->deleteFileAfterSend();
    }
}
