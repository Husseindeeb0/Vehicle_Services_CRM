<?php

use App\Features\ServiceCatalog\Controllers\ServiceController;
use App\Features\ServiceCatalog\Controllers\SubServiceController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('services')->group(function () {
    Route::get('/', [ServiceController::class, 'index']);
    Route::post('/', [ServiceController::class, 'store']);
    Route::get('{service}', [ServiceController::class, 'show'])->whereNumber('service');
    Route::get('{service}/sub-services', [SubServiceController::class, 'index'])->whereNumber('service');
    Route::patch('{service}', [ServiceController::class, 'update'])->whereNumber('service');
    Route::delete('{service}', [ServiceController::class, 'destroy'])->whereNumber('service');
});
