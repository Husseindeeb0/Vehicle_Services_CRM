<?php

namespace App\Features\Statuses\DTOs;

use App\Features\Statuses\Enums\StatusType;
use App\Features\Statuses\Requests\StoreStatusRequest;

final readonly class CreateStatusData
{
    public function __construct(
        public StatusType $type,
        public string $name,
        public ?string $color,
        public bool $isDefault,
    ) {}

    public static function fromRequest(StoreStatusRequest $request): self
    {
        return new self(
            type: StatusType::from($request->validated('type')),
            name: $request->validated('name'),
            color: $request->validated('color'),
            isDefault: $request->boolean('is_default'),
        );
    }
}
