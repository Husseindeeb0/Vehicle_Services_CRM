<?php

namespace App\Features\Reminders\Requests\Reminders;

use Illuminate\Foundation\Http\FormRequest;

class StoreReminderRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'client_id' => ['required', 'integer', 'exists:clients,client_id'],
            'title' => ['required', 'string', 'max:150'],
            'note' => ['nullable', 'string', 'max:2000'],
            'remind_at' => ['required', 'date'],
        ];
    }
}
