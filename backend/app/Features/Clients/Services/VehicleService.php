<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Vehicle;
use Illuminate\Database\Eloquent\Collection;

class VehicleService
{
    public function getAll(?int $clientId = null): Collection
    {
        $query = Vehicle::with('client')->latest('vehicle_id');

        if ($clientId) {
            $query->where('client_id', $clientId);
        }

        return $query->get();
    }

    public function create(array $data): Vehicle
    {
        $vehicle = Vehicle::create($data);

        return $vehicle->load('client');
    }

    public function update(Vehicle $vehicle, array $data): Vehicle
    {
        $vehicle->update($data);

        return $vehicle->fresh('client');
    }

    public function delete(Vehicle $vehicle): void
    {
        $vehicle->delete();
    }
}
