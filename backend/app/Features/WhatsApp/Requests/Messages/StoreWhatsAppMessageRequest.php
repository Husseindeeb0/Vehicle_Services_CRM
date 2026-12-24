<?php

namespace App\Features\WhatsApp\Requests\Messages;

use App\Features\WhatsApp\Enums\MessagePurpose;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreWhatsAppMessageRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'integer', 'exists:clients,client_id'],
            'lead_id' => ['nullable', 'integer', 'exists:leads,lead_id'],
            'message_template_id' => ['nullable', 'integer', 'exists:message_templates,message_template_id'],
            'purpose' => ['sometimes', 'nullable', Rule::enum(MessagePurpose::class)],
            'phone' => ['required', 'string', 'max:20'],
            'body' => ['required', 'string'],
        ];
    }
}
