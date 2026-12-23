<?php

namespace App\Features\Statuses\Requests;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['required', Rule::enum(StatusType::class)],
            'name' => ['required', 'string', 'max:50', Rule::unique('statuses', 'name')->where('type', $this->input('type'))],
            'color' => ['nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            'is_default' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.unique' => 'A status with this name already exists.',
            'color.regex' => 'The color must be a hexadecimal value such as #22C55E.',
        ];
    }
}
