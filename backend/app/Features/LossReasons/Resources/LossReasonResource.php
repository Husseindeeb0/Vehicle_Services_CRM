<?php

namespace App\Features\LossReasons\Resources;

use App\Features\LossReasons\Models\LossReason;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * service_id and service_name are null when the reason fits every service.
 *
 * @mixin LossReason
 */
class LossReasonResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'loss_reason_id' => $this->loss_reason_id,
            'name' => $this->name,
            'service_id' => $this->service_id,
            'service_name' => $this->service?->name,
            'is_active' => $this->is_active,
        ];
    }
}
