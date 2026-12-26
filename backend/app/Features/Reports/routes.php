<?php

use App\Features\Reports\Controllers\ClientReportController;
use App\Features\Reports\Controllers\DealReportController;
use App\Features\Reports\Controllers\ServiceReportController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->get('reports/clients/{client}/services', [ClientReportController::class, 'services']);

Route::middleware('auth:sanctum')->prefix('reports/services')->group(function () {
    Route::get('/', [ServiceReportController::class, 'index']);
    Route::get('export', [ServiceReportController::class, 'export'])->middleware('throttle:exports');
});

// Reports only read. The three endpoints take the same filters, so the screen, the totals and the file always agree.
Route::middleware('auth:sanctum')->prefix('reports/deals')->group(function () {
    Route::get('/', [DealReportController::class, 'index']);
    Route::get('summary', [DealReportController::class, 'summary']);
    Route::get('export', [DealReportController::class, 'export'])->middleware('throttle:exports');
});
