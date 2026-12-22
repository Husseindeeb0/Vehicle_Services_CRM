<?php

namespace App\Features\LossReasons\DTOs;

use App\Features\LossReasons\Requests\StoreLossReasonRequest;

final readonly class CreateLossReasonData
{
    /**
     * @param  ?int  $serviceId  null = the reason fits every service
     */
    public function __construct(
        public string $name,
        public ?int $serviceId,
        public bool $isActive,
    ) {}

    public static function fromRequest(StoreLossReasonRequest $request): self
    {
        return new self(
            name: $request->validated('name'),
            serviceId: $request->filled('service_id') ? $request->integer('service_id') : null,
            isActive: $request->boolean('is_active', true),
        );
    }
}
