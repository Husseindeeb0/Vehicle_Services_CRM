<?php

namespace App\Features\Statuses\Resources;

use App\Features\Statuses\Models\Status;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * system_key is null for ordinary statuses. When set, the status can only be renamed and recolored.
 *
 * @mixin Status
 */
class StatusResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'status_id' => $this->status_id,
            'type' => $this->type,
            'name' => $this->name,
            'color' => $this->color,
            'system_key' => $this->system_key,
            'is_default' => $this->is_default,
        ];
    }
}
