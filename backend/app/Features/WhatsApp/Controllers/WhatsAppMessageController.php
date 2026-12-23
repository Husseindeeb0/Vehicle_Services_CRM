<?php

namespace App\Features\WhatsApp\Controllers;

use App\Features\WhatsApp\Models\WhatsAppMessage;
use App\Features\WhatsApp\Requests\Messages\PrepareWhatsAppMessageRequest;
use App\Features\WhatsApp\Requests\Messages\StoreWhatsAppMessageRequest;
use App\Features\WhatsApp\Services\WhatsAppService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class WhatsAppMessageController
{
    public function __construct(
        protected WhatsAppService $whatsAppService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $clientId = $request->query('client_id');

        return response()->json([
            'data' => $this->whatsAppService->getMessages($clientId ? (int) $clientId : null),
        ], 200);
    }

    public function prepare(PrepareWhatsAppMessageRequest $request): JsonResponse
    {
        return response()->json([
            'data' => $this->whatsAppService->prepareMessage($request->validated()),
        ], 200);
    }

    public function store(StoreWhatsAppMessageRequest $request): JsonResponse
    {
        $message = $this->whatsAppService->logSentMessage($request->validated());

        return response()->json([
            'message' => 'WhatsApp message logged successfully',
            'data' => $message,
        ], 201);
    }

    public function destroy(WhatsAppMessage $whatsappMessage): JsonResponse
    {
        $this->whatsAppService->undoSentMessage($whatsappMessage);

        return response()->json([
            'message' => 'WhatsApp message confirmation undone',
        ], 200);
    }
}
