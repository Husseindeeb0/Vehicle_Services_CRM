<?php

namespace App\Features\Leads\DTOs;

use App\Features\Leads\Requests\UpdateLeadRequest;

/**
 * What a PATCH sent. A field that was not sent is not in $fields, so "not sent" (keep it) and null (clear it)
 * stay different.
 */
final readonly class UpdateLeadData
{
    /**
     * @param  array<string, mixed>  $fields  column => new value
     */
    public function __construct(
        public array $fields,
    ) {}

    public static function fromRequest(UpdateLeadRequest $request): self
    {
        return new self(
            fields: $request->safe()->only([
                'vehicle_id', 'service_id', 'sub_service_id', 'status_id', 'loss_reason_id', 'amount', 'due_date', 'notes',
            ]),
        );
    }
}
