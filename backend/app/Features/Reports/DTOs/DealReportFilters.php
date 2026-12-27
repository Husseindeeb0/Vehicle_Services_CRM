<?php

namespace App\Features\Reports\DTOs;

use App\Features\Reports\Enums\DealDateType;
use App\Features\Reports\Requests\DealReportRequest;
use Carbon\CarbonImmutable;

/**
 * Which deals the report is about. Null = no filter.
 */
final readonly class DealReportFilters
{
    public function __construct(
        public DealDateType $dateType = DealDateType::Deal,
        public ?CarbonImmutable $dateFrom = null,
        public ?CarbonImmutable $dateTo = null,
        public ?int $clientId = null,
        public ?int $serviceId = null,
        public ?int $statusId = null,
        public ?bool $isInvoiceSent = null,
    ) {}

    public static function fromRequest(DealReportRequest $request): self
    {
        return new self(
            dateType: $request->enum('date_type', DealDateType::class) ?? DealDateType::Deal,
            dateFrom: $request->filled('date_from') ? CarbonImmutable::parse($request->validated('date_from')) : null,
            dateTo: $request->filled('date_to') ? CarbonImmutable::parse($request->validated('date_to')) : null,
            clientId: $request->filled('client_id') ? $request->integer('client_id') : null,
            serviceId: $request->filled('service_id') ? $request->integer('service_id') : null,
            statusId: $request->filled('status_id') ? $request->integer('status_id') : null,
            isInvoiceSent: $request->filled('is_invoice_sent') ? $request->boolean('is_invoice_sent') : null,
        );
    }
}
