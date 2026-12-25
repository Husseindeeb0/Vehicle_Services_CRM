<?php

use App\Features\Auth\Controllers\AdminController;
use App\Features\Auth\Controllers\AuthController;
use App\Features\Clients\Controllers\ClientController;
use App\Features\Clients\Controllers\VehicleController;
use App\Features\Reminders\Controllers\AdminNotificationController;
use App\Features\Reminders\Controllers\ReminderController;
use App\Features\WhatsApp\Controllers\MessageTemplateController;
use App\Features\WhatsApp\Controllers\WhatsAppMessageController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:login');

    Route::middleware('auth:sanctum')->group(function () {
        Route::get('/me', [AuthController::class, 'me']);
        Route::post('/logout', [AuthController::class, 'logout']);
    });
});

Route::middleware('auth:sanctum')->group(function () {
    Route::apiResource('admins', AdminController::class)->except(['update']);
    Route::apiResource('clients', ClientController::class);
    Route::delete('clients/{client}/force', [ClientController::class, 'forceDelete']);
    Route::apiResource('vehicles', VehicleController::class);
    Route::apiResource('reminders', ReminderController::class);
    Route::patch('reminders/{reminder}/done', [ReminderController::class, 'markAsDone']);

    Route::prefix('notifications')->group(function () {
        Route::get('/', [AdminNotificationController::class, 'index']);
        Route::post('/check', [AdminNotificationController::class, 'check']);
        Route::patch('/read-all', [AdminNotificationController::class, 'markAllAsRead']);
        Route::patch('/{notification}/read', [AdminNotificationController::class, 'markAsRead']);
    });

    Route::apiResource('message-templates', MessageTemplateController::class);
    Route::get('whatsapp-messages', [WhatsAppMessageController::class, 'index']);
    Route::get('whatsapp-messages/leads', [WhatsAppMessageController::class, 'leads']);
    Route::post('whatsapp-messages/prepare', [WhatsAppMessageController::class, 'prepare']);
    Route::post('whatsapp-messages', [WhatsAppMessageController::class, 'store']);
    Route::delete('whatsapp-messages/{whatsappMessage}', [WhatsAppMessageController::class, 'destroy']);
});

// The features that have their own routes.php: Statuses, ServiceCatalog, LossReasons, Leads and Deals.
foreach (glob(app_path('Features/*/routes.php')) as $featureRoutes) {
    require $featureRoutes;
}
