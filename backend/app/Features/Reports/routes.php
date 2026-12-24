<?php

use App\Features\Reports\Controllers\DealReportController;
use Illuminate\Support\Facades\Route;

// Reports only read. The three endpoints take the same filters, so the screen, the totals and the file always agree.
Route::middleware('auth:sanctum')->prefix('reports/deals')->group(function () {
    Route::get('/', [DealReportController::class, 'index']);
    Route::get('summary', [DealReportController::class, 'summary']);
    Route::get('export', [DealReportController::class, 'export']);
});
