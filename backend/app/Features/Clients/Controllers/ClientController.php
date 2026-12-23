<?php

namespace App\Features\Clients\Controllers;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Requests\Clients\StoreClientRequest;
use App\Features\Clients\Requests\Clients\UpdateClientRequest;
use App\Features\Clients\Services\ClientService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ClientController
{
    public function __construct(
        protected ClientService $clientService
    ) {}

    public function index(Request $request): JsonResponse
    {
        $includeArchived = $request->boolean('include_archived');

        return response()->json([
            'data' => $this->clientService->getAll($includeArchived),
        ], 200);
    }

    public function store(StoreClientRequest $request): JsonResponse
    {
        $client = $this->clientService->create($request->validated());

        return response()->json([
            'message' => 'Client created successfully',
            'data' => $client,
        ], 201);
    }

    public function show(Client $client): JsonResponse
    {
        return response()->json([
            'data' => $client->load(['status', 'vehicles', 'reminders']),
        ], 200);
    }

    public function update(UpdateClientRequest $request, Client $client): JsonResponse
    {
        $updated = $this->clientService->update($client, $request->validated());

        return response()->json([
            'message' => 'Client updated successfully',
            'data' => $updated,
        ], 200);
    }

    public function destroy(Client $client): JsonResponse
    {
        $archived = $this->clientService->archive($client);

        return response()->json([
            'message' => 'Client archived successfully',
            'data' => $archived,
        ], 200);
    }
}
