<?php

namespace App\Features\Reports\Requests;

use App\Features\Reports\Enums\DealDateType;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class DealReportRequest extends PaginatedRequest
{
    /**
     * ?page= from PaginatedRequest, and optional ?date_type= (deal, expiry or invoice) with ?date_from= and ?date_to=
     * (both days included), ?client_id=, ?service_id=, ?status_id= and ?is_invoice_sent=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'date_type' => ['sometimes', 'nullable', Rule::enum(DealDateType::class)],
            'date_from' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            // after_or_equal compares only when date_from was sent too.
            'date_to' => ['sometimes', 'nullable', 'date_format:Y-m-d', Rule::when($this->filled('date_from'), 'after_or_equal:date_from')],
            'client_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'service_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            'status_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            // In an address a boolean is text: the frontend sends "true", which the boolean rule refuses.
            'is_invoice_sent' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['date_to.after_or_equal' => 'The "to" date must be the same as the "from" date or after it.'];
    }
}
