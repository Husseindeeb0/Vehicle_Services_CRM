<?php

namespace App\Features\LossReasons\Requests;

use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexLossReasonRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= (part of the name) from PaginatedRequest, and optional ?service_id= and ?is_active=.
     * The dropdown of a lost lead sends both: the lead's service, and is_active=true.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'service_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
            // In an address a boolean is text: the frontend sends "true", which the boolean rule refuses.
            'is_active' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
        ];
    }

    /**
     * Null = the reasons of all services.
     */
    public function serviceId(): ?int
    {
        return $this->filled('service_id') ? $this->integer('service_id') : null;
    }

    /**
     * Null = active and inactive reasons.
     */
    public function isActive(): ?bool
    {
        return $this->filled('is_active') ? $this->boolean('is_active') : null;
    }
}
