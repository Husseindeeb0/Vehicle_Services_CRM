<?php

namespace App\Features\Reminders\Requests\Reminders;

use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexReminderRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= from PaginatedRequest, and the optional ?client_id= and ?state=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'client_id' => ['sometimes', 'nullable', 'integer'],
            'state' => ['sometimes', 'nullable', Rule::in(['pending', 'overdue', 'done'])],
        ];
    }

    public function clientId(): ?int
    {
        return $this->filled('client_id') ? $this->integer('client_id') : null;
    }

    /**
     * pending = not done yet, overdue = not done and its time has passed, done. Null = all.
     */
    public function state(): ?string
    {
        return $this->validated('state');
    }
}
