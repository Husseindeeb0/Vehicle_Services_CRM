<?php

use App\Features\Deals\Controllers\DealController;
use Illuminate\Support\Facades\Route;

// No POST: a deal is only created by converting a lead (Leads feature). No DELETE: a deal is cancelled instead.
Route::middleware('auth:sanctum')->prefix('deals')->group(function () {
    Route::get('/', [DealController::class, 'index']);
    Route::get('{deal}', [DealController::class, 'show'])->whereNumber('deal');
    Route::patch('{deal}', [DealController::class, 'update'])->whereNumber('deal');
});
