<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Vehicle;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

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
