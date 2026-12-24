<?php

namespace App\Features\Reports\Resources;

use App\Features\Deals\Models\Deal;
use App\Features\Deals\Resources\DealResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Everything DealResource shows, and the details that only the report needs.
 *
 * @mixin Deal
 */
class DealReportResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $deal = (new DealResource($this->resource))->toArray($request);
        $vehicle = $this->lead->vehicle;

        return [
            ...$deal,
            'client' => [...$deal['client'], 'email' => $this->lead->client->email],
            'vehicle' => $vehicle === null ? null : [
                ...$deal['vehicle'],
                'make' => $vehicle->make,
                'model' => $vehicle->model,
                'year' => $vehicle->year,
            ],
            'lead_created_at' => $this->lead->created_at,
        ];
    }
}
