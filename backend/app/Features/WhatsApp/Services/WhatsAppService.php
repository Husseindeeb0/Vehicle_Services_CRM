<?php

namespace App\Features\WhatsApp\Services;

use App\Features\Clients\Models\Client;
use App\Features\Leads\Models\Lead;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\DB;

class WhatsAppService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of templates, newest first. Can be limited to one purpose, to one fixed template, or to active or inactive
     * ones. The search looks in the name and text.
     */
    public function getTemplates(?MessagePurpose $purpose = null, ?bool $isActive = null, ?string $search = null, ?MessagePurpose $systemKey = null): LengthAwarePaginator
    {
        $query = MessageTemplate::latest('message_template_id');

        if ($purpose) {
            $query->where('purpose', $purpose);
        }

        if ($systemKey) {
            $query->where('system_key', $systemKey);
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
        // System templates (welcome, follow_up, reminder) can be edited, never deleted.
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
     * One page of what a message to this client can be about, newest first: open leads, and leads whose deal is active. The
     * search looks in the service name and plate number.
     */
    public function getMessageLeads(int $clientId, ?string $search = null): LengthAwarePaginator
    {
        $query = $this->messageLeads($clientId)->with(['client', 'subService']);

        if ($search) {
            // Grouped, or the "or" would also cancel the other filters.
            $query->where(fn ($query) => $query
                ->whereRelation('service', 'name', 'like', '%'.$search.'%')
                ->orWhereRelation('vehicle', 'plate_number', 'like', '%'.$search.'%'));
        }

        return $this->paginationService->paginate($query);
    }

    /**
     * Fills the template, or the text the admin wrote, with the real client, vehicle, service and expiry date. Nothing is
     * saved. Refuses everything that logSentMessage refuses, because after sending it would be too late.
     *
     * @return array{client_id: int, lead_id: int|null, message_template_id: int|null, phone: string, body: string, wa_url: string}
     */
    public function prepareMessage(array $data): array
    {
        $client = Client::with(['status', 'vehicles'])->findOrFail($data['client_id']);
        $template = $this->getActiveTemplate($data['message_template_id'] ?? null);
        $lead = $this->checkMessage($client, $template, $data['lead_id'] ?? null);

        $writtenBody = $data['body'] ?? '';
        $body = $this->renderBody($writtenBody === '' ? ($template->body ?? '') : $writtenBody, $client, $lead);
        // The admin is about to open WhatsApp with their text. A template that was only chosen is still shown with what is
        // missing, so they can write it themselves.
        if ($writtenBody !== '') {
            $this->refuseEmptyPlaceholders($body);
        }

        $digits = preg_replace('/\D+/', '', $client->phone) ?? '';

        return [
            'client_id' => $client->client_id,
            'lead_id' => $lead?->lead_id,
            'message_template_id' => $template?->message_template_id,
            'phone' => $client->phone,
            'body' => $body,
            'wa_url' => "https://wa.me/{$digits}?text=".rawurlencode($body),
        ];
    }

    /**
     * Records a WhatsApp message after the admin confirms it was sent. The template decides which rules it follows: a text
     * the admin wrote alone is never counted as a welcome or a follow-up.
     */
    public function logSentMessage(array $data): WhatsAppMessage
    {
        return DB::transaction(function () use ($data) {
            // Locked, so two requests at once cannot both save the only welcome.
            $client = Client::with(['status', 'vehicles'])
                ->lockForUpdate()
                ->findOrFail($data['client_id']);

            $template = $this->getActiveTemplate($data['message_template_id'] ?? null);
            $lead = $this->checkMessage($client, $template, $data['lead_id'] ?? null);

            $data['body'] = $this->renderBody($data['body'], $client, $lead);
            $this->refuseEmptyPlaceholders($data['body']);

            $purpose = $this->getPurpose($template);
            $message = WhatsAppMessage::create([...$data, 'purpose' => $purpose]);

            if ($purpose === MessagePurpose::Welcome) {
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
     * Replaces the placeholders ({name}, {client_name}, {plate_number}, {service}, {expires_at}) with the real values. One
     * without a value stays in the text, so the admin sees what is missing.
     *
     * Without a lead ("General"), the client's newest open lead or active deal gives the values. A closed one never does:
     * its service or date would be wrong.
     */
    public function renderBody(string $body, Client $client, ?Lead $lead = null): string
    {
        $lead ??= $this->messageLeads($client->client_id)->first();

        $vehicle = $lead?->vehicle;
        // With several vehicles, nobody can know which one is meant.
        if ($vehicle === null && $client->vehicles->count() === 1) {
            $vehicle = $client->vehicles->first();
        }

        $values = [
            '{name}' => $client->full_name,
            '{client_name}' => $client->full_name,
            '{plate_number}' => $vehicle === null ? null : trim("{$vehicle->plate_code} {$vehicle->plate_number}"),
            '{service}' => $lead?->service->name,
            '{expires_at}' => $lead?->deal?->expires_at?->toDateString(),
        ];

        return strtr($body, array_filter($values));
    }

    /**
     * Refuses a text with a placeholder that has no value, or the client would receive "{service}".
     */
    private function refuseEmptyPlaceholders(string $body): void
    {
        if (preg_match('/\{(name|client_name|plate_number|service|expires_at)\}/', $body, $found)) {
            abort(409, "There is no value for {$found[0]}. Write it yourself or remove it from the message.");
        }
    }

    /**
     * Every rule of a message. Returns the lead it is about, or null for "General".
     */
    private function checkMessage(Client $client, ?MessageTemplate $template, ?int $leadId): ?Lead
    {
        $this->ensureClientCanReceiveMessages($client);
        $lead = $this->getMessageLead($client, $leadId);

        $purpose = $this->getPurpose($template);
        if ($purpose === MessagePurpose::Welcome && $client->welcome_sent_at !== null) {
            abort(409, "A welcome message was already sent to \"{$client->full_name}\".");
        }
        // A new client has no lead yet, so the welcome never needs one. The other templates are about a service.
        if ($template !== null && $purpose !== MessagePurpose::Welcome && $lead === null) {
            abort(409, "Choose the lead or deal that \"{$template->name}\" is about.");
        }
        $this->ensureNoFollowUpToday($client, $purpose);

        return $lead;
    }

    /**
     * What a template counts as. Only the fixed templates have a key and rules: the admin can rename them, and the rules
     * stay. All other templates and written texts have none.
     */
    private function getPurpose(?MessageTemplate $template): ?MessagePurpose
    {
        return MessagePurpose::tryFrom($template->system_key ?? '');
    }

    /**
     * The client's open leads and leads with an active deal, newest first.
     *
     * @return Builder<Lead>
     */
    private function messageLeads(int $clientId): Builder
    {
        return Lead::query()
            ->openOrWithActiveDeal()
            ->where('client_id', $clientId)
            ->with(['vehicle', 'service', 'deal'])
            ->latest('lead_id');
    }

    /**
     * The chosen lead. Refused when it is another client's, and when it is lost or its deal was cancelled or has expired.
     */
    private function getMessageLead(Client $client, ?int $leadId): ?Lead
    {
        if ($leadId === null) {
            return null;
        }

        if (! $client->leads()->whereKey($leadId)->exists()) {
            abort(409, "This lead does not belong to \"{$client->full_name}\".");
        }

        $lead = $this->messageLeads($client->client_id)->find($leadId);
        if ($lead === null) {
            abort(409, 'This lead is lost, or its deal was cancelled or has expired, so no message can be sent about it.');
        }

        return $lead;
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
     * One follow-up or reminder message per client a day. Undoing today's message allows another one.
     */
    private function ensureNoFollowUpToday(Client $client, ?MessagePurpose $purpose): void
    {
        if (! in_array($purpose, [MessagePurpose::FollowUp, MessagePurpose::Reminder], true)) {
            return;
        }

        $alreadySent = WhatsAppMessage::query()
            ->where('client_id', $client->client_id)
            ->where('purpose', $purpose)
            ->whereDate('created_at', today())
            ->exists();

        if ($alreadySent) {
            $label = $purpose === MessagePurpose::Reminder ? 'reminder' : 'follow-up';
            abort(409, "A {$label} message was already sent to \"{$client->full_name}\" today.");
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
}
