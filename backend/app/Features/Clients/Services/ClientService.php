<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Client;
use Illuminate\Database\Eloquent\Collection;

class ClientService
{
    public function getAll(bool $includeArchived = false): Collection
    {
        $query = Client::with(['status', 'vehicles'])->latest('client_id');

        if (! $includeArchived) {
            $query->whereNull('archived_at');
        }

        return $query->get();
    }

    public function create(array $data): Client
    {
        $client = Client::create($data);

        return $client->load(['status', 'vehicles']);
    }

    public function update(Client $client, array $data): Client
    {
        $client->update($data);

        return $client->fresh(['status', 'vehicles']);
    }

    public function archive(Client $client): Client
    {
        $client->update(['archived_at' => now()]);

        return $client->fresh(['status', 'vehicles']);
    }
}
