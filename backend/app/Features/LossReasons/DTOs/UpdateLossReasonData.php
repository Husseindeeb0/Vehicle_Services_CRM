<?php

namespace App\Features\LossReasons\DTOs;

use App\Features\LossReasons\Requests\UpdateLossReasonRequest;

/**
 * What a PATCH sent. A field that was not sent is not in $fields, so "not sent" (keep it) and null (every service)
 * stay different.
 */
final readonly class UpdateLossReasonData
{
    /**
     * @param  array{name?: string, service_id?: ?int, is_active?: bool}  $fields
     */
    public function __construct(
        public array $fields,
    ) {}

    public static function fromRequest(UpdateLossReasonRequest $request): self
    {
        return new self(
            fields: $request->safe()->only(['name', 'service_id', 'is_active']),
        );
    }
}
