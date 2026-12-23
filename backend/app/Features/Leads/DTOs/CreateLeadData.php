<?php

namespace App\Features\Leads\DTOs;

use App\Features\Leads\Requests\StoreLeadRequest;

final readonly class CreateLeadData
{
    /**
     * @param  ?int  $statusId  null = the default lead status
     */
    public function __construct(
        public int $clientId,
        public ?int $vehicleId,
        public int $serviceId,
        public ?int $subServiceId,
        public ?int $statusId,
        public ?int $lossReasonId,
        public ?string $amount,
        public ?string $dueDate,
        public ?string $notes,
    ) {}

    public static function fromRequest(StoreLeadRequest $request): self
    {
        $getId = fn (string $key) => $request->filled($key) ? $request->integer($key) : null;

        return new self(
            clientId: $request->integer('client_id'),
            vehicleId: $getId('vehicle_id'),
            serviceId: $request->integer('service_id'),
            subServiceId: $getId('sub_service_id'),
            statusId: $getId('status_id'),
            lossReasonId: $getId('loss_reason_id'),
            amount: $request->validated('amount'),
            dueDate: $request->validated('due_date'),
            notes: $request->validated('notes'),
        );
    }
}
