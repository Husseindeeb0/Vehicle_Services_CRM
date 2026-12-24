<?php

namespace App\Features\WhatsApp\Services;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;

class WhatsAppService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of templates, newest first. Can be limited to one purpose, or to active or inactive ones. The search looks
     * in the name and text.
     */
    public function getTemplates(?MessagePurpose $purpose = null, ?bool $isActive = null, ?string $search = null): LengthAwarePaginator
    {
        $query = MessageTemplate::latest('message_template_id');

        if ($purpose) {
            $query->where('purpose', $purpose);
        }

        if ($isActive !== null) {
            $query->where('is_active', $isActive);
        }

        if ($search) {
            $query->whereAny(['name', 'body'], 'like', '%'.$search.'%');
        }

        return $this->paginationService->paginate($query);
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
        // System templates (welcome, follow_up) can be edited, never deleted.
        if ($template->system_key !== null) {
            abort(409, "\"{$template->name}\" is a system template, so it cannot be deleted. You can edit it instead.");
        }

        // Used templates stay as history for logged messages.
        if ($template->messages()->exists()) {
            abort(409, 'This template has already been used in sent messages and cannot be deleted.');
        }

        $template->delete();
    }

    /**
     * One page of sent messages, newest first. Can be limited to one client or one purpose. The search looks in the phone,
     * text and client name.
     */
    public function getMessages(?int $clientId = null, ?MessagePurpose $purpose = null, ?string $search = null): LengthAwarePaginator
    {
        $query = WhatsAppMessage::with(['client', 'template'])
            ->latest('whatsapp_message_id');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        if ($purpose) {
            $query->where('purpose', $purpose);
        }

        if ($search) {
            // Grouped, or the "or" would also cancel the other filters.
            $query->where(fn ($query) => $query
                ->whereAny(['phone', 'body'], 'like', '%'.$search.'%')
                ->orWhereRelation('client', 'full_name', 'like', '%'.$search.'%'));
        }

        return $this->paginationService->paginate($query);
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
        $template = $this->getActiveTemplate($data['message_template_id'] ?? null);
        $resolvedPurpose = $data['purpose'] ?? $template?->system_key ?? $template?->purpose?->value;

        // Already here, before WhatsApp opens: after sending it would be too late.
        if ($resolvedPurpose === MessagePurpose::Welcome->value && $client->welcome_sent_at !== null) {
            abort(409, "A welcome message was already sent to \"{$client->full_name}\".");
        }
        $this->ensureNoFollowUpToday($client, $resolvedPurpose);

        [$lead, $deal] = $this->resolveLeadAndDeal(
            $client,
            $data['lead_id'] ?? null,
            $data['deal_id'] ?? null
        );

        $rawBody = $data['body'] ?? '';

        if ($rawBody === '' && $template !== null) {
            $rawBody = $template->body;
        }

        $renderedBody = $this->renderBody($rawBody, $client, $lead, $deal);
        $digits = preg_replace('/\D+/', '', $client->phone) ?? '';

        return [
            'client_id' => $client->client_id,
            'lead_id' => $lead?->lead_id,
            'message_template_id' => $template?->message_template_id,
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

            $template = $this->getActiveTemplate($data['message_template_id'] ?? null);
            $resolvedPurpose = $data['purpose'] ?? $template?->system_key ?? $template?->purpose?->value;
            if ($resolvedPurpose !== null) {
                $data['purpose'] = $resolvedPurpose;
            }

            $isWelcome = $resolvedPurpose === MessagePurpose::Welcome->value;
            if ($isWelcome && $client->welcome_sent_at !== null) {
                abort(409, "A welcome message was already sent to \"{$client->full_name}\".");
            }

            $this->ensureNoFollowUpToday($client, $resolvedPurpose);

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
        $vehicle = $lead?->vehicle;
        if ($vehicle === null && $client->vehicles->count() === 1) {
            $vehicle = $client->vehicles->first();
        }
        $plate = $vehicle
            ? trim(implode(' ', array_filter([$vehicle->plate_code, $vehicle->plate_number])))
            : '';

        $serviceName = $lead?->service?->name ?? '';
        $expiresAt = $deal?->expires_at?->toDateString()
            ?? $lead?->deal?->expires_at?->toDateString()
            ?? '';

        $replacements = [
            '{name}' => $client->full_name,
            '{client_name}' => $client->full_name,
        ];
        if ($plate !== '') {
            $replacements['{plate_number}'] = $plate;
        }
        if ($serviceName !== '') {
            $replacements['{service}'] = $serviceName;
        }
        if ($expiresAt !== '') {
            $replacements['{expires_at}'] = $expiresAt;
        }

        return strtr($body, $replacements);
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
     * One follow-up message per client a day. Undoing today's message allows another one.
     */
    private function ensureNoFollowUpToday(Client $client, ?string $purpose): void
    {
        if ($purpose !== MessagePurpose::FollowUp->value) {
            return;
        }

        $alreadySent = WhatsAppMessage::query()
            ->where('client_id', $client->client_id)
            ->where('purpose', MessagePurpose::FollowUp)
            ->whereDate('created_at', today())
            ->exists();

        if ($alreadySent) {
            abort(409, "A follow-up message was already sent to \"{$client->full_name}\" today.");
        }
    }

    /**
     * The chosen template, or null when none was chosen. Refused when it is not active.
     */
    private function getActiveTemplate(?int $templateId): ?MessageTemplate
    {
        if ($templateId === null) {
            return null;
        }

        $template = MessageTemplate::findOrFail($templateId);
        if (! $template->is_active) {
            abort(409, "The template \"{$template->name}\" is not active. Enable it first or choose another one.");
        }

        return $template;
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
        } else {
            // When sent from Clients/Templates without a specific lead or deal, fall back to the client's latest lead/deal.
            $lead = $client->leads()
                ->with(['vehicle', 'service', 'deal'])
                ->latest('lead_id')
                ->first();
            $deal = $lead?->deal;
        }

        if ($lead !== null && (int) $lead->client_id !== (int) $client->client_id) {
            abort(409, "This lead does not belong to \"{$client->full_name}\".");
        }

        return [$lead, $deal];
    }
}
