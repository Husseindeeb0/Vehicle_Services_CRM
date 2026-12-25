<?php

namespace App\Features\Clients\Controllers;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Requests\Clients\IndexClientRequest;
use App\Features\Clients\Requests\Clients\StoreClientRequest;
use App\Features\Clients\Requests\Clients\UpdateClientRequest;
use App\Features\Clients\Services\ClientService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Resources\Json\JsonResource;

class ClientController
{
    public function __construct(
        protected ClientService $clientService
    ) {}

    public function index(IndexClientRequest $request): AnonymousResourceCollection
    {
        return JsonResource::collection($this->clientService->getAll(
            $request->includeArchived(),
            $request->search(),
            $request->onlyFollowUpDue(),
        ));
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
            // The counts are for the numbers on the tabs: each tab loads its own list only when it is opened.
            'data' => $client->load(['status', 'vehicles', 'reminders'])->loadCount(['vehicles', 'reminders', 'whatsappMessages']),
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

    public function forceDelete(Client $client): JsonResponse
    {
        $this->clientService->delete($client);

        return response()->json([
            'message' => 'Client deleted successfully',
        ], 200);
    }
}
