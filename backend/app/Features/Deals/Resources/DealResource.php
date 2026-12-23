<?php

namespace App\Features\Deals\Resources;

use App\Features\Deals\Models\Deal;
use App\Features\Leads\Resources\LeadResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * is_invoice_sent is for the checkbox; it only says whether invoice_sent_at has a date.
 *
 * @mixin Deal
 */
class DealResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'deal_id' => $this->deal_id,
            'lead_id' => $this->lead_id,
            ...LeadResource::getClientAndService($this->lead),
            'status' => [
                'status_id' => $this->status->status_id,
                'name' => $this->status->name,
                'color' => $this->status->color,
                'system_key' => $this->status->system_key,
            ],
            'cancel_reason' => $this->cancel_reason,
            'amount' => $this->amount,
            'is_invoice_sent' => $this->invoice_sent_at !== null,
            'invoice_sent_at' => $this->invoice_sent_at,
            'expires_at' => $this->expires_at?->format('Y-m-d'),
            'notes' => $this->notes,
            'created_at' => $this->created_at,
        ];
    }
}
