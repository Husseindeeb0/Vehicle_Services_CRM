<?php

namespace App\Features\WhatsApp\Requests\Messages;

use App\Features\WhatsApp\Enums\MessagePurpose;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class PrepareWhatsAppMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'integer', 'exists:clients,client_id'],
            'message_template_id' => ['nullable', 'integer', 'exists:message_templates,message_template_id'],
            'purpose' => ['nullable', Rule::enum(MessagePurpose::class)],
            'lead_id' => ['nullable', 'integer', 'exists:leads,lead_id'],
            'deal_id' => ['nullable', 'integer', 'exists:deals,deal_id'],
            'body' => ['nullable', 'string'],
        ];
    }
}
