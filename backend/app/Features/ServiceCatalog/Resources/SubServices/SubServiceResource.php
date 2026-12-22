<?php

namespace App\Features\ServiceCatalog\Resources\SubServices;

use App\Features\ServiceCatalog\Models\SubService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin SubService
 */
class SubServiceResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'sub_service_id' => $this->sub_service_id,
            'name' => $this->name,
            'is_active' => $this->is_active,
        ];
    }
}
