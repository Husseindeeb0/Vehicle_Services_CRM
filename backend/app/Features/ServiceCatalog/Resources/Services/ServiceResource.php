<?php

namespace App\Features\ServiceCatalog\Resources\Services;

use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Resources\SubServices\SubServiceResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * sub_services is an empty list when the service has none. When the service is inactive, its sub-services cannot be
 * chosen either, whatever their own is_active says.
 *
 * @mixin Service
 */
class ServiceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'service_id' => $this->service_id,
            'name' => $this->name,
            'description' => $this->description,
            'is_active' => $this->is_active,
            'sub_services' => SubServiceResource::collection($this->subServices),
        ];
    }
}
