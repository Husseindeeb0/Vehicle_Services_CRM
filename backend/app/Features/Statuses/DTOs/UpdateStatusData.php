<?php

namespace App\Features\Statuses\DTOs;

use App\Features\Statuses\Requests\UpdateStatusRequest;

/**
 * What a PATCH sent. A field that was not sent is not in $fields, so "not sent" (keep it) and null (clear it)
 * stay different.
 */
final readonly class UpdateStatusData
{
    /**
     * @param  array{name?: string, color?: ?string}  $fields
     */
    public function __construct(
        public array $fields,
        public bool $makeDefault,
    ) {}

    public static function fromRequest(UpdateStatusRequest $request): self
    {
        return new self(
            fields: $request->safe()->only(['name', 'color']),
            makeDefault: $request->has('is_default'),
        );
    }
}
