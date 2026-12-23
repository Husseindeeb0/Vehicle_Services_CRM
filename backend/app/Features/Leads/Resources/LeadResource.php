<?php

namespace App\Features\Leads\Resources;

use App\Features\Leads\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * closed_at is null while the lead is open. deal_id is set once the lead was converted.
 *
 * @mixin Lead
 */
class LeadResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'lead_id' => $this->lead_id,
            'client' => [
                'client_id' => $this->client->client_id,
                'full_name' => $this->client->full_name,
                'phone' => $this->client->phone,
            ],
            'vehicle' => $this->vehicle === null ? null : [
                'vehicle_id' => $this->vehicle->vehicle_id,
                'plate_code' => $this->vehicle->plate_code,
                'plate_number' => $this->vehicle->plate_number,
            ],
            'service' => [
                'service_id' => $this->service->service_id,
                'name' => $this->service->name,
            ],
            'sub_service' => $this->subService === null ? null : [
                'sub_service_id' => $this->subService->sub_service_id,
                'name' => $this->subService->name,
            ],
            'status' => [
                'status_id' => $this->status->status_id,
                'name' => $this->status->name,
                'color' => $this->status->color,
                'system_key' => $this->status->system_key,
            ],
            'loss_reason' => $this->lossReason === null ? null : [
                'loss_reason_id' => $this->lossReason->loss_reason_id,
                'name' => $this->lossReason->name,
            ],
            'amount' => $this->amount,
            'due_date' => $this->due_date?->format('Y-m-d'),
            'is_overdue' => $this->isOverdue(),
            'closed_at' => $this->closed_at,
            'notes' => $this->notes,
            'deal_id' => $this->deal?->deal_id,
            'created_at' => $this->created_at,
        ];
    }
}
