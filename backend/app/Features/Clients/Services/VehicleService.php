<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;
use Illuminate\Support\Str;

class VehicleService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of vehicles, newest first: all, or one client's. The search looks in the plate number.
     */
    public function getAll(?int $clientId = null, ?string $search = null): LengthAwarePaginator
    {
        $query = Vehicle::with('client')->latest('vehicle_id');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        if ($search) {
            $query->where('plate_number', 'like', '%'.$search.'%');
        }

        return $this->paginationService->paginate($query);
    }

    public function create(array $data): Vehicle
    {
        $this->ensurePlateIsFree($data['plate_code'] ?? null, $data['plate_number']);

        $vehicle = Vehicle::create($data);

        return $vehicle->load('client');
    }

    public function update(Vehicle $vehicle, array $data): Vehicle
    {
        $vehicle->fill($data);
        // Only when the plate changes. An edit may send one part of it, so the other part comes from the vehicle.
        if ($vehicle->isDirty(['plate_code', 'plate_number'])) {
            $this->ensurePlateIsFree($vehicle->plate_code, $vehicle->plate_number, $vehicle->vehicle_id);
        }
        $vehicle->save();

        return $vehicle->fresh('client');
    }

    /**
     * Makes the client's vehicles match the list: removes the missing ones, edits those with an ID and adds the others.
     * Refused by the same rules as a single vehicle. The caller must run it in a transaction.
     *
     * @param  list<array<string, mixed>>  $items
     */
    public function saveVehicles(Client $client, array $items): void
    {
        $existing = $client->vehicles()->get()->keyBy('vehicle_id');

        // 1. Remove first, so the plate of a removed vehicle is free for another one.
        foreach ($existing->except(array_filter(array_column($items, 'vehicle_id'))) as $vehicle) {
            $this->delete($vehicle);
        }

        // 2. Edit the ones with an ID, add the others.
        foreach ($items as $item) {
            $values = Arr::except($item, 'vehicle_id');
            if (isset($item['vehicle_id'])) {
                $this->update($existing[$item['vehicle_id']], $values);
            } else {
                $this->create([...$values, 'client_id' => $client->client_id]);
            }
        }
    }

    /**
     * Deletes a vehicle. Refused while a lead is for it.
     */
    public function delete(Vehicle $vehicle): void
    {
        // Leads must keep the vehicle they were for. This also covers deals, because every deal has a lead.
        $leads = $vehicle->leads()->count();
        if ($leads > 0) {
            $plate = $this->formatPlate($vehicle->plate_code, $vehicle->plate_number);
            abort(409, "The vehicle \"{$plate}\" is used by {$leads} ".Str::plural('lead', $leads).', so it cannot be deleted.');
        }

        $vehicle->delete();
    }

    /**
     * A plate belongs to one vehicle only.
     */
    private function ensurePlateIsFree(?string $plateCode, string $plateNumber, ?int $exceptVehicleId = null): void
    {
        $existing = Vehicle::query()
            ->with('client:client_id,full_name')
            // Two plates without a letter are also the same plate, which the database's unique index does not see.
            ->where('plate_code', $plateCode)
            ->where('plate_number', $plateNumber)
            ->when($exceptVehicleId !== null, fn ($query) => $query->whereKeyNot($exceptVehicleId))
            ->first();

        if ($existing) {
            $plate = $this->formatPlate($plateCode, $plateNumber);
            abort(409, "The plate \"{$plate}\" is already registered for \"{$existing->client->full_name}\".");
        }
    }

    /**
     * "B 123456". The letter is optional.
     */
    private function formatPlate(?string $plateCode, string $plateNumber): string
    {
        return trim("{$plateCode} {$plateNumber}");
    }
}
