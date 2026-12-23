<?php

namespace App\Features\Leads\Requests;

use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexLeadRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= (client's name, phone or plate number) from PaginatedRequest, and optional ?client_id=,
     * ?service_id=, ?status_id=, ?is_open= and ?overdue=true.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'client_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'service_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'status_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            // In an address a boolean is text: the frontend sends "true", which the boolean rule refuses.
            'is_open' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
            'overdue' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
        ];
    }

    public function clientId(): ?int
    {
        return $this->filled('client_id') ? $this->integer('client_id') : null;
    }

    public function serviceId(): ?int
    {
        return $this->filled('service_id') ? $this->integer('service_id') : null;
    }

    public function statusId(): ?int
    {
        return $this->filled('status_id') ? $this->integer('status_id') : null;
    }

    /**
     * True = open leads, false = closed ones (won or lost), null = all.
     */
    public function isOpen(): ?bool
    {
        return $this->filled('is_open') ? $this->boolean('is_open') : null;
    }

    /**
     * True = only open leads whose due date has passed. False = all leads.
     */
    public function onlyOverdue(): bool
    {
        return $this->boolean('overdue');
    }
}
