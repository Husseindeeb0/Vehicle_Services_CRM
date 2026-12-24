<?php

namespace App\Features\Reports\Requests;

use App\Shared\Pagination\PaginatedRequest;

class ClientServicesRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= (service name) from PaginatedRequest, and the optional ?service_id=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'service_id' => ['sometimes', 'nullable', 'integer'],
        ];
    }

    public function serviceId(): ?int
    {
        return $this->filled('service_id') ? $this->integer('service_id') : null;
    }
}
