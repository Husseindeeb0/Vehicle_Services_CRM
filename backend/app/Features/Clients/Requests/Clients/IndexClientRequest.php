<?php

namespace App\Features\Clients\Requests\Clients;

use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexClientRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= from PaginatedRequest, and the optional ?include_archived= and ?follow_up_due=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            // In an address a boolean is text: the frontend sends "true", which the boolean rule refuses.
            'include_archived' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
            'follow_up_due' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
        ];
    }

    public function includeArchived(): bool
    {
        return $this->boolean('include_archived');
    }

    /**
     * True = only clients whose follow-up date is today or earlier.
     */
    public function onlyFollowUpDue(): bool
    {
        return $this->boolean('follow_up_due');
    }
}
