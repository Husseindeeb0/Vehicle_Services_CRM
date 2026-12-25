<?php

namespace App\Features\WhatsApp\Requests\Messages;

use Illuminate\Foundation\Http\FormRequest;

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
            'phone' => ['required', 'string', 'max:20'],
            // Longer than a template (2000), because the filled-in names make the text longer.
            'body' => ['required', 'string', 'max:4000'],
        ];
    }
}
