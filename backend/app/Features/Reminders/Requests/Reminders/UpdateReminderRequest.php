<?php

namespace App\Features\Reminders\Requests\Reminders;

use Illuminate\Foundation\Http\FormRequest;

class UpdateReminderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'title' => ['sometimes', 'string', 'max:150'],
            'note' => ['nullable', 'string', 'max:2000'],
            'remind_at' => ['sometimes', 'date'],
            'done_at' => ['nullable', 'date'],
        ];
    }
}
