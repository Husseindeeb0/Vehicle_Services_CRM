<?php

namespace App\Features\Clients\Controllers;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Requests\Clients\StoreClientRequest;
use App\Features\Clients\Requests\Clients\UpdateClientRequest;
use App\Features\Clients\Services\ClientService;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientController
{
    public function __construct(
        protected ClientService $clientService
    ) {}

    public function index(PaginatedRequest $request): AnonymousResourceCollection
    {
        $includeArchived = $request->boolean('include_archived');

        return JsonResource::collection($this->clientService->getAll($includeArchived, $request->search()));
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
