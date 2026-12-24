<?php

namespace App\Features\WhatsApp\Resources\Messages;

use App\Features\Leads\Models\Lead;
use App\Features\Leads\Resources\LeadResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * What a message can be about. deal_id is null for an open lead, and set for a lead that became a deal.
 *
 * @mixin Lead
 */
class MessageLeadResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'lead_id' => $this->lead_id,
            'deal_id' => $this->deal?->deal_id,
            ...LeadResource::getClientAndService($this->resource),
            'expires_at' => $this->deal?->expires_at?->format('Y-m-d'),
        ];
    }
}
