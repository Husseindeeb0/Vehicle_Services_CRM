<?php

namespace App\Features\WhatsApp\Controllers;

use App\Features\WhatsApp\Models\WhatsAppMessage;
use App\Features\WhatsApp\Requests\Messages\IndexWhatsAppMessageRequest;
use App\Features\WhatsApp\Requests\Messages\MessageLeadsRequest;
use App\Features\WhatsApp\Requests\Messages\PrepareWhatsAppMessageRequest;
use App\Features\WhatsApp\Requests\Messages\StoreWhatsAppMessageRequest;
use App\Features\WhatsApp\Resources\Messages\MessageLeadResource;
use App\Features\WhatsApp\Services\WhatsAppService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class WhatsAppMessageController
{
    public function __construct(
        protected WhatsAppService $whatsAppService
    ) {}

    public function index(IndexWhatsAppMessageRequest $request): AnonymousResourceCollection
    {
        return JsonResource::collection(
            $this->whatsAppService->getMessages($request->clientId(), $request->purpose(), $request->search())
        );
    }

    /**
     * The leads and deals of one client that a message can be about, for the dropdown.
     */
    public function leads(MessageLeadsRequest $request): AnonymousResourceCollection
    {
        return MessageLeadResource::collection($this->whatsAppService->getMessageLeads($request->clientId(), $request->search()));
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
