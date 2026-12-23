<?php

namespace App\Features\WhatsApp\Controllers;

use App\Features\WhatsApp\Requests\StoreWhatsAppMessageRequest;
use App\Features\WhatsApp\Services\WhatsAppService;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class WhatsAppMessageController
{
    public function __construct(
        protected WhatsAppService $whatsAppService
    ) {}

    public function index(PaginatedRequest $request): AnonymousResourceCollection
    {
        $clientId = $request->query('client_id');

        return JsonResource::collection($this->whatsAppService->getMessages($clientId ? (int) $clientId : null));
    }

    public function store(StoreWhatsAppMessageRequest $request): JsonResponse
    {
        $message = $this->whatsAppService->logSentMessage($request->validated());

        return response()->json([
            'message' => 'WhatsApp message logged successfully',
            'data' => $message,
        ], 201);
    }
}
