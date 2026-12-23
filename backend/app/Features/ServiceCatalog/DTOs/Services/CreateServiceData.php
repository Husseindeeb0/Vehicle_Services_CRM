<?php

namespace App\Features\ServiceCatalog\DTOs\Services;

use App\Features\ServiceCatalog\DTOs\SubServices\SubServiceData;
use App\Features\ServiceCatalog\Requests\StoreServiceRequest;

final readonly class CreateServiceData
{
    /**
     * @param  list<SubServiceData>  $subServices
     */
    public function __construct(
        public string $name,
        public ?string $description,
        public bool $isActive,
        public array $subServices,
    ) {}

    public static function fromRequest(StoreServiceRequest $request): self
    {
        return new self(
            name: $request->validated('name'),
            description: $request->validated('description'),
            isActive: $request->boolean('is_active', true),
            subServices: SubServiceData::fromList($request->validated('sub_services', [])),
        );
    }
}
