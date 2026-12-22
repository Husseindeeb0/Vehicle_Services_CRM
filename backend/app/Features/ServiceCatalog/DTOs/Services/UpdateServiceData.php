<?php

namespace App\Features\ServiceCatalog\DTOs\Services;

use App\Features\ServiceCatalog\DTOs\SubServices\SubServiceData;
use App\Features\ServiceCatalog\Requests\UpdateServiceRequest;

/**
 * What a PATCH sent. A field that was not sent is not in $fields, so "not sent" (keep it) and null (clear it)
 * stay different.
 */
final readonly class UpdateServiceData
{
    /**
     * @param  array{name?: string, description?: ?string, is_active?: bool}  $fields
     * @param  ?list<SubServiceData>  $subServices  the whole new list. Null = not sent: keep the current ones
     */
    public function __construct(
        public array $fields,
        public ?array $subServices,
    ) {}

    public static function fromRequest(UpdateServiceRequest $request): self
    {
        return new self(
            fields: $request->safe()->only(['name', 'description', 'is_active']),
            subServices: $request->has('sub_services') ? SubServiceData::fromList($request->validated('sub_services', [])) : null,
        );
    }
}
