<?php

namespace App\Features\ServiceCatalog\Requests;

use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexServiceRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= (part of the name) from PaginatedRequest, and an optional ?is_active=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            // In an address a boolean is text: the frontend sends "true", which the boolean rule refuses.
            'is_active' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
        ];
    }

    /**
     * Null = active and inactive services.
     */
    public function isActive(): ?bool
    {
        return $this->filled('is_active') ? $this->boolean('is_active') : null;
    }
}
