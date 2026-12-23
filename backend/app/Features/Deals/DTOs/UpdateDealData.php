<?php

namespace App\Features\Deals\DTOs;

use App\Features\Deals\Requests\UpdateDealRequest;

/**
 * What a PATCH sent. A field that was not sent is not in $fields, so "not sent" (keep it) and null (clear it)
 * stay different.
 */
final readonly class UpdateDealData
{
    /**
     * @param  array<string, mixed>  $fields  column => new value
     * @param  ?bool  $isInvoiceSent  null = not sent: keep it as it is
     */
    public function __construct(
        public array $fields,
        public ?bool $isInvoiceSent,
    ) {}

    public static function fromRequest(UpdateDealRequest $request): self
    {
        return new self(
            fields: $request->safe()->only(['status_id', 'cancel_reason', 'amount', 'expires_at', 'notes']),
            isInvoiceSent: $request->has('is_invoice_sent') ? $request->boolean('is_invoice_sent') : null,
        );
    }
}
