<?php

namespace App\Features\WhatsApp\Controllers;

use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Requests\MessageTemplates\StoreMessageTemplateRequest;
use App\Features\WhatsApp\Requests\MessageTemplates\UpdateMessageTemplateRequest;
use App\Features\WhatsApp\Services\WhatsAppService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MessageTemplateController
{
    public function __construct(
        protected WhatsAppService $whatsAppService
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'data' => $this->whatsAppService->getTemplates($request->query('purpose')),
        ], 200);
    }

    public function store(StoreMessageTemplateRequest $request): JsonResponse
    {
        $template = $this->whatsAppService->createTemplate($request->validated());

        return response()->json([
            'message' => 'Template created successfully',
            'data' => $template,
        ], 201);
    }

    public function show(MessageTemplate $messageTemplate): JsonResponse
    {
        return response()->json([
            'data' => $messageTemplate,
        ], 200);
    }

    public function update(UpdateMessageTemplateRequest $request, MessageTemplate $messageTemplate): JsonResponse
    {
        $updated = $this->whatsAppService->updateTemplate($messageTemplate, $request->validated());

        return response()->json([
            'message' => 'Template updated successfully',
            'data' => $updated,
        ], 200);
    }

    public function destroy(MessageTemplate $messageTemplate): JsonResponse
    {
        $this->whatsAppService->deleteTemplate($messageTemplate);

        return response()->json([
            'message' => 'Template deleted successfully',
        ], 200);
    }
}
