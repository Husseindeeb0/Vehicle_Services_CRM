<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Client;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

class ClientService
{
    public function __construct(
        protected PaginationService $paginationService
    ) {}

    /**
     * One page of clients, newest first. The search looks in the name, phone, email, and the vehicles' plate, make and model.
     */
    public function getAll(bool $includeArchived = false, ?string $search = null, bool $onlyFollowUpDue = false): LengthAwarePaginator
    {
        $query = Client::with(['status', 'vehicles'])->latest('client_id');

        if (! $includeArchived) {
            $query->whereNull('archived_at');
        }

        if ($onlyFollowUpDue) {
            $query->whereDate('follow_up_date', '<=', today());
        }

        if ($search) {
            // Grouped, or the "or" would also cancel the archived filter.
            $query->where(fn($query) => $query
                ->where('full_name', 'like', '%' . $search . '%')
                ->orWhere('phone', 'like', '%' . $search . '%')
                ->orWhere('email', 'like', '%' . $search . '%')
                ->orWhereHas('vehicles', fn($query) => $query->whereAny(['plate_number', 'make', 'model'], 'like', '%' . $search . '%')));
        }

        return $this->paginationService->paginate($query);
    }

    public function create(array $data): Client
    {
        $client = Client::create($data);

        return $client->load(['status', 'vehicles']);
    }

    public function update(Client $client, array $data): Client
    {
        return DB::transaction(function () use ($client, $data) {
            $hasVehicles = array_key_exists('vehicles', $data);
            $vehicles = $data['vehicles'] ?? [];
            $clientData = Arr::except($data, ['vehicles']);

            $client->update($clientData);

            if ($hasVehicles) {
                $keptIds = [];
                foreach ($vehicles as $vehicleData) {
                    $vehicleId = $vehicleData['vehicle_id'] ?? null;
                    $payload = Arr::except($vehicleData, ['vehicle_id']);

                    if ($vehicleId) {
                        $client->vehicles()->where('vehicle_id', $vehicleId)->update($payload);
                        $keptIds[] = $vehicleId;
                    } else {
                        $created = $client->vehicles()->create($payload);
                        $keptIds[] = $created->vehicle_id;
                    }
                }

                $client->vehicles()->whereNotIn('vehicle_id', $keptIds)->delete();
            }

            return $client->fresh(['status', 'vehicles']);
        });
    }

    public function archive(Client $client): Client
    {
        $client->update(['archived_at' => now()]);

        return $client->fresh(['status', 'vehicles']);
    }

    /**
     * Permanently deletes a client only when they have no related records (for clients added by mistake).
     */
    public function delete(Client $client): void
    {
        if (
            $client->leads()->exists()
            || $client->vehicles()->exists()
            || $client->reminders()->exists()
            || $client->whatsappMessages()->exists()
        ) {
            abort(409, "\"{$client->full_name}\" has related records (leads, vehicles, reminders, or messages), so it cannot be deleted. Archive the client instead.");
        }

        DB::transaction(function () use ($client): void {
            // The scheduled check creates these alerts by itself, so they do not stop the delete. They mean nothing without
            // the client, and the database refuses to delete a client who still has them.
            $client->notifications()->delete();
            $client->delete();
        });
    }
}
