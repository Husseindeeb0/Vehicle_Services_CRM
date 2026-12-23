<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Vehicle;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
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
     * Deletes a vehicle. Refused while a lead is for it.
     */
    public function delete(Vehicle $vehicle): void
    {
        // Leads must keep the vehicle they were for. This also covers deals, because every deal has a lead.
        $leads = $vehicle->leads()->count();
        if ($leads > 0) {
            abort(409, "This vehicle is used by {$leads} ".Str::plural('lead', $leads).', so it cannot be deleted.');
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
            $plate = trim("{$plateCode} {$plateNumber}");
            abort(409, "The plate \"{$plate}\" is already registered for \"{$existing->client->full_name}\".");
        }
    }
}
