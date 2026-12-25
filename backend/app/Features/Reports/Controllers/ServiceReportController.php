<?php

namespace App\Features\Reports\Controllers;

use App\Features\Reports\DTOs\ServiceReportFilters;
use App\Features\Reports\Requests\ServiceReportRequest;
use App\Features\Reports\Services\ServiceReportService;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\BinaryFileResponse;

class ServiceReportController
{
    public function __construct(
        private readonly ServiceReportService $serviceReportService,
    ) {}

    public function index(ServiceReportRequest $request): JsonResponse
    {
        return response()->json(['data' => $this->serviceReportService->getReport(ServiceReportFilters::fromRequest($request))]);
    }

    public function export(ServiceReportRequest $request): BinaryFileResponse
    {
        $path = $this->serviceReportService->createExcelFile(ServiceReportFilters::fromRequest($request));

        return response()
            ->download($path, 'services-report-'.today()->toDateString().'.xlsx')
            ->deleteFileAfterSend();
    }
}
