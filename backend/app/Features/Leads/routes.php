<?php

use App\Features\Leads\Controllers\LeadController;
use Illuminate\Support\Facades\Route;

Route::middleware('auth:sanctum')->prefix('leads')->group(function () {
    Route::get('/', [LeadController::class, 'index']);
    Route::post('/', [LeadController::class, 'store']);
    Route::get('{lead}', [LeadController::class, 'show'])->whereNumber('lead');
    Route::patch('{lead}', [LeadController::class, 'update'])->whereNumber('lead');
    Route::post('{lead}/convert', [LeadController::class, 'convert'])->whereNumber('lead');
    Route::delete('{lead}', [LeadController::class, 'destroy'])->whereNumber('lead');
});
