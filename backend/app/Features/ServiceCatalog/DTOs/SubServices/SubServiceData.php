<?php

namespace App\Features\ServiceCatalog\DTOs\SubServices;

/**
 * One sub-service from the service's form.
 */
final readonly class SubServiceData
{
    /**
     * @param  ?int  $subServiceId  null = a new one
     * @param  ?bool  $isActive  null = not sent: unchanged, or active for a new one
     */
    public function __construct(
        public ?int $subServiceId,
        public string $name,
        public ?bool $isActive,
    ) {}

    /**
     * @param  list<array{sub_service_id?: int|string|null, name: string, is_active?: bool|int|string}>  $items
     * @return list<self>
     */
    public static function fromList(array $items): array
    {
        return array_values(array_map(fn (array $item) => new self(
            subServiceId: isset($item['sub_service_id']) ? (int) $item['sub_service_id'] : null,
            name: $item['name'],
            isActive: isset($item['is_active']) ? (bool) $item['is_active'] : null,
        ), $items));
    }
}
