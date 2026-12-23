<?php

namespace App\Features\WhatsApp\Services;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\DB;

class WhatsAppService
{
    public function getTemplates(?string $purpose = null): Collection
    {
        $query = MessageTemplate::latest('message_template_id');

        if ($purpose) {
            $query->where('purpose', $purpose);
        }

        return $query->get();
    }

    public function createTemplate(array $data): MessageTemplate
    {
        return MessageTemplate::create($data);
    }

    public function updateTemplate(MessageTemplate $template, array $data): MessageTemplate
    {
        $template->update($data);

        return $template->fresh();
    }

    public function deleteTemplate(MessageTemplate $template): void
    {
        // Used templates stay as history for logged messages; deactivate instead.
        if ($template->messages()->exists()) {
            abort(409, 'This template has already been used in sent messages. Disable it instead.');
        }

        $template->delete();
    }

    public function getMessages(?int $clientId = null): Collection
    {
        $query = WhatsAppMessage::with(['client', 'template'])
            ->latest('whatsapp_message_id');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        return $query->get();
    }

    /**
     * Resolves template placeholders from real DB records so the admin sees and opens
     * a ready-to-send wa.me message with client, vehicle, service, and expiry filled in.
     *
     * @return array{client_id: int, lead_id: int|null, message_template_id: int|null, phone: string, body: string, wa_url: string}
     */
    public function prepareMessage(array $data): array
    {
        $client = Client::with(['status', 'vehicles'])->findOrFail($data['client_id']);
        $this->ensureClientCanReceiveMessages($client);

        [$lead, $deal] = $this->resolveLeadAndDeal(
            $client,
            $data['lead_id'] ?? null,
            $data['deal_id'] ?? null
        );

        $templateId = $data['message_template_id'] ?? null;
        $rawBody = $data['body'] ?? '';

        if ($rawBody === '' && $templateId !== null) {
            $template = MessageTemplate::findOrFail($templateId);
            $rawBody = $template->body;
        }

        $renderedBody = $this->renderBody($rawBody, $client, $lead, $deal);
        $digits = preg_replace('/\D+/', '', $client->phone) ?? '';

        return [
            'client_id' => $client->client_id,
            'lead_id' => $lead?->lead_id,
            'message_template_id' => $templateId !== null ? (int) $templateId : null,
            'phone' => $client->phone,
            'body' => $renderedBody,
            'wa_url' => "https://wa.me/{$digits}?text=".rawurlencode($renderedBody),
        ];
    }

    /**
     * Records a WhatsApp message after the admin manually confirms it was sent via wa.me.
     */
    public function logSentMessage(array $data): WhatsAppMessage
    {
        return DB::transaction(function () use ($data) {
            $client = Client::with(['status', 'vehicles'])
                ->lockForUpdate()
                ->findOrFail($data['client_id']);

            $this->ensureClientCanReceiveMessages($client);

            $isWelcome = ($data['purpose'] ?? null) === MessagePurpose::Welcome->value;
            if ($isWelcome && $client->welcome_sent_at !== null) {
                abort(409, "A welcome message was already sent to \"{$client->full_name}\".");
            }

            [$lead, $deal] = $this->resolveLeadAndDeal(
                $client,
                $data['lead_id'] ?? null,
                null
            );

            // Guarantee placeholders are always resolved from DB before persisting.
            $data['body'] = $this->renderBody($data['body'], $client, $lead, $deal);

            $message = WhatsAppMessage::create($data);

            if ($isWelcome) {
                $client->update(['welcome_sent_at' => now()]);
            }

            return $message->load(['client', 'template']);
        });
    }

    /**
     * Undoes a sent confirmation (deletes the row and clears welcome_sent_at when applicable).
     */
    public function undoSentMessage(WhatsAppMessage $message): void
    {
        DB::transaction(function () use ($message) {
            $client = Client::lockForUpdate()->findOrFail($message->client_id);
            $wasWelcome = $message->purpose === MessagePurpose::Welcome;

            $message->delete();

            if ($wasWelcome) {
                $hasOtherWelcome = WhatsAppMessage::query()
                    ->where('client_id', $client->client_id)
                    ->where('purpose', MessagePurpose::Welcome)
                    ->exists();

                if (! $hasOtherWelcome) {
                    $client->update(['welcome_sent_at' => null]);
                }
            }
        });
    }

    /**
     * Replaces template placeholders ({name}, {client_name}, {plate_number}, {service}, {expires_at})
     * using real database values.
     */
    public function renderBody(string $body, Client $client, ?Lead $lead = null, ?Deal $deal = null): string
    {
        $vehicle = $lead?->vehicle ?? $client->vehicles->first();
        $plate = $vehicle
            ? trim(implode(' ', array_filter([$vehicle->plate_code, $vehicle->plate_number])))
            : '';

        $serviceName = $lead?->service?->name ?? '';
        $expiresAt = $deal?->expires_at?->toDateString()
            ?? $lead?->deal?->expires_at?->toDateString()
            ?? '';

        return strtr($body, [
            '{name}' => $client->full_name,
            '{client_name}' => $client->full_name,
            '{plate_number}' => $plate,
            '{service}' => $serviceName,
            '{expires_at}' => $expiresAt,
        ]);
    }

    private function ensureClientCanReceiveMessages(Client $client): void
    {
        if ($client->status?->system_key === StatusKey::Blocked) {
            abort(409, "\"{$client->full_name}\" is blocked, so no WhatsApp messages can be sent.");
        }

        if ($client->archived_at !== null) {
            abort(409, "\"{$client->full_name}\" is archived, so no WhatsApp messages can be sent.");
        }
    }

    /**
     * @return array{0: Lead|null, 1: Deal|null}
     */
    private function resolveLeadAndDeal(Client $client, ?int $leadId, ?int $dealId): array
    {
        $lead = null;
        $deal = null;

        if ($dealId !== null) {
            $deal = Deal::with(['lead.vehicle', 'lead.service'])->findOrFail($dealId);
            $lead = $deal->lead;
        } elseif ($leadId !== null) {
            $lead = Lead::with(['vehicle', 'service', 'deal'])->findOrFail($leadId);
            $deal = $lead->deal;
        }

        if ($lead !== null && (int) $lead->client_id !== (int) $client->client_id) {
            abort(409, "This lead does not belong to \"{$client->full_name}\".");
        }

        return [$lead, $deal];
    }
}
