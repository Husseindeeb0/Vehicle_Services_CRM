<?php

use App\Features\Statuses\Controllers\StatusController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('statuses')->group(function () {
    Route::get('/', [StatusController::class, 'index']);
    Route::post('/', [StatusController::class, 'store']);
    Route::get('{status}/records', [StatusController::class, 'records'])->whereNumber('status');
    Route::patch('{status}', [StatusController::class, 'update'])->whereNumber('status');
    Route::delete('{status}', [StatusController::class, 'destroy'])->whereNumber('status');
});
