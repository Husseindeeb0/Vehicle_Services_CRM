<?php

namespace App\Features\Statuses\Requests;

use App\Features\Statuses\Models\Status;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * PATCH: only the fields sent change. A color sent as null is cleared.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Status $status */
        $status = $this->route('status');

        return [
            'type' => ['prohibited'],
            'name' => [
                'sometimes', 'required', 'string', 'max:50',
                Rule::unique('statuses', 'name')->where('type', $status->type->value)->ignore($status),
            ],
            'color' => ['sometimes', 'nullable', 'string', 'regex:/^#[0-9A-Fa-f]{6}$/'],
            // Only true: a type always needs a default, so it is changed by choosing another one.
            'is_default' => ['sometimes', 'accepted'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'type.prohibited' => 'The type of a status cannot be changed.',
            'name.unique' => 'A status with this name already exists.',
            'color.regex' => 'The color must be a hexadecimal value such as #22C55E.',
            'is_default.accepted' => 'To change the default, make another status the default.',
        ];
    }
}
