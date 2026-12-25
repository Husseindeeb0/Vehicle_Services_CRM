<?php

use App\Features\LossReasons\Controllers\LossReasonController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('loss-reasons')->group(function () {
    Route::get('/', [LossReasonController::class, 'index']);
    Route::post('/', [LossReasonController::class, 'store'])->middleware('idempotent');
    Route::patch('{lossReason}', [LossReasonController::class, 'update'])->whereNumber('lossReason');
    Route::delete('{lossReason}', [LossReasonController::class, 'destroy'])->whereNumber('lossReason');
});
