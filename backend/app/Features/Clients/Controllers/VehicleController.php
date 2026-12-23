<?php

namespace App\Features\Clients\Controllers;

use App\Features\Clients\Models\Vehicle;
use App\Features\Clients\Requests\Vehicles\StoreVehicleRequest;
use App\Features\Clients\Requests\Vehicles\UpdateVehicleRequest;
use App\Features\Clients\Services\VehicleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class VehicleController
{
    public function __construct(
        protected VehicleService $vehicleService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $clientId = $request->query('client_id');

        return response()->json([
            'data' => $this->vehicleService->getAll($clientId ? (int) $clientId : null),
        ], 200);
    }

    public function store(StoreVehicleRequest $request): JsonResponse
    {
        $vehicle = $this->vehicleService->create($request->validated());

        return response()->json([
            'message' => 'Vehicle created successfully',
            'data' => $vehicle,
        ], 201);
    }

    public function show(Vehicle $vehicle): JsonResponse
    {
        return response()->json([
            'data' => $vehicle->load('client'),
        ], 200);
    }

    public function update(UpdateVehicleRequest $request, Vehicle $vehicle): JsonResponse
    {
        $updated = $this->vehicleService->update($vehicle, $request->validated());

        return response()->json([
            'message' => 'Vehicle updated successfully',
            'data' => $updated,
        ], 200);
    }

    public function destroy(Vehicle $vehicle): JsonResponse
    {
        $this->vehicleService->delete($vehicle);

        return response()->json([
            'message' => 'Vehicle deleted successfully',
        ], 200);
    }
}
