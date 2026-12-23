<?php

namespace App\Features\WhatsApp\Requests\MessageTemplates;

use App\Features\WhatsApp\Enums\MessagePurpose;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateMessageTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'purpose' => ['sometimes', Rule::enum(MessagePurpose::class)],
            'name' => ['sometimes', 'string', 'max:191'],
            'body' => ['sometimes', 'string'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
