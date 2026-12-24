<?php

namespace App\Features\Reports\Resources;

use App\Features\ServiceCatalog\Models\Service;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Support\Carbon;

/**
 * A service with what one client did with it. The numbers are added by ClientReportService.
 *
 * @mixin Service
 */
class ClientServiceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'service_id' => $this->service_id,
            'name' => $this->name,
            'leads_count' => $this->leads_count,
            'deals_count' => $this->deals_count,
            // The newest lead or deal.
            'last_activity_on' => Carbon::parse(max($this->last_lead_at, $this->last_deal_at))->toDateString(),
        ];
    }
}
