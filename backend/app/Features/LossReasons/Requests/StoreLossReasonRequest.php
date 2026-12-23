<?php

namespace App\Features\LossReasons\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLossReasonRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Without a service, the reason fits every service. An equal name is checked in LossReasonService.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:150'],
            'service_id' => ['nullable', 'integer', Rule::exists('services', 'service_id')],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'service_id.exists' => 'This service no longer exists.',
        ];
    }
}
