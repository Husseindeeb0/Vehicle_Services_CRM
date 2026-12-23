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
            ...self::getClientAndService($this->resource),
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

    /**
     * Who the lead is for and what they want. Also used by DealResource, because a deal gets these from its lead.
     *
     * @return array<string, mixed>
     */
    public static function getClientAndService(Lead $lead): array
    {
        return [
            'client' => [
                'client_id' => $lead->client->client_id,
                'full_name' => $lead->client->full_name,
                'phone' => $lead->client->phone,
            ],
            'vehicle' => $lead->vehicle === null ? null : [
                'vehicle_id' => $lead->vehicle->vehicle_id,
                'plate_code' => $lead->vehicle->plate_code,
                'plate_number' => $lead->vehicle->plate_number,
            ],
            'service' => [
                'service_id' => $lead->service->service_id,
                'name' => $lead->service->name,
            ],
            'sub_service' => $lead->subService === null ? null : [
                'sub_service_id' => $lead->subService->sub_service_id,
                'name' => $lead->subService->name,
            ],
        ];
    }
}
