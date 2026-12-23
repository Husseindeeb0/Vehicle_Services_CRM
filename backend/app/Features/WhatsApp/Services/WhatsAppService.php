<?php

namespace App\Features\WhatsApp\Services;

use App\Features\Clients\Models\Client;
use App\Features\WhatsApp\Models\MessageTemplate;
use App\Features\WhatsApp\Models\WhatsAppMessage;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Support\Facades\Log;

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

    public function logSentMessage(array $data): WhatsAppMessage
    {
        $message = WhatsAppMessage::create($data);

        if (($data['purpose'] ?? null) === 'welcome') {
            $client = Client::find($data['client_id']);
            if ($client && is_null($client->welcome_sent_at)) {
                $client->update(['welcome_sent_at' => now()]);
            }
        }

        return $message->load(['client', 'template']);
    }


    public function sendWelcomeMessage(Client $client): ?WhatsAppMessage
    {

        if (! is_null($client->welcome_sent_at)) {
            return null;
        }

        $template = MessageTemplate::where('purpose', 'welcome')
            ->where('is_active', true)
            ->first();

        $body = $template
            ? str_replace('{name}', $client->full_name, $template->body)
            : "Welcome {$client->full_name}! Thank you for working with us.";


        Log::info("WhatsApp [WELCOME] sent to {$client->phone}: {$body}");

        $message = WhatsAppMessage::create([
            'client_id' => $client->client_id,
            'message_template_id' => $template?->message_template_id,
            'purpose' => 'welcome',
            'phone' => $client->phone,
            'body' => $body,
        ]);


        $client->update(['welcome_sent_at' => now()]);

        return $message;
    }

    public function sendFollowUpMessage(Client $client): ?WhatsAppMessage
    {
        // منع تكرار إرسال المتابعة بنفس اليوم فقط (بس بتنبعت بأيام تانية عادي)
        $alreadySentToday = WhatsAppMessage::where('client_id', $client->client_id)
            ->where('purpose', 'follow_up')
            ->whereDate('created_at', today())
            ->exists();

        if ($alreadySentToday) {
            return null;
        }

        $template = MessageTemplate::where('purpose', 'follow_up')
            ->where('is_active', true)
            ->first();

        $body = $template
            ? str_replace('{name}', $client->full_name, $template->body)
            : "Hi {$client->full_name}, just following up with you regarding your vehicle service.";

        Log::info("WhatsApp [FOLLOW_UP] sent to {$client->phone}: {$body}");

        return WhatsAppMessage::create([
            'client_id' => $client->client_id,
            'message_template_id' => $template?->message_template_id,
            'purpose' => 'follow_up',
            'phone' => $client->phone,
            'body' => $body,
        ]);
    }
}
