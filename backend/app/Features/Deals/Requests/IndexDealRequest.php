<?php

namespace App\Features\Deals\Requests;

use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexDealRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= (client's name, phone or plate number) from PaginatedRequest, and optional ?client_id=,
     * ?service_id=, ?status_id= and ?is_invoice_sent=.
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
            'is_invoice_sent' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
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
     * Null = deals with and without a sent invoice.
     */
    public function isInvoiceSent(): ?bool
    {
        return $this->filled('is_invoice_sent') ? $this->boolean('is_invoice_sent') : null;
    }
}
