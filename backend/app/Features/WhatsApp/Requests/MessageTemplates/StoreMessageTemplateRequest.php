<?php

namespace App\Features\WhatsApp\Requests\MessageTemplates;

use App\Features\WhatsApp\Enums\MessagePurpose;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreMessageTemplateRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'purpose' => ['sometimes', 'nullable', Rule::enum(MessagePurpose::class)],
            'name' => ['required', 'string', 'max:100'],
            'body' => ['required', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
