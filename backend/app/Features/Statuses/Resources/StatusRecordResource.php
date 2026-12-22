<?php

namespace App\Features\Statuses\Resources;

use App\Features\Clients\Models\Client;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * A client, lead or deal that has a status: enough to recognize it in a list. record_id is its client_id, lead_id or
 * deal_id. service_name and plate_number are null for clients.
 *
 * @property Client|Lead|Deal $resource
 */
class StatusRecordResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $record = $this->resource;
        $lead = $record instanceof Deal ? $record->lead : ($record instanceof Lead ? $record : null);
        $client = $record instanceof Client ? $record : $lead->client;

        return [
            'record_id' => $record->getKey(),
            'client_name' => $client->full_name,
            'service_name' => $lead?->service->name,
            'plate_number' => $lead?->vehicle === null ? null : trim("{$lead->vehicle->plate_code} {$lead->vehicle->plate_number}"),
        ];
    }
}
