<?php

namespace App\Features\Clients\Services;

use App\Features\Clients\Models\Client;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Arr;
use Illuminate\Support\Facades\DB;

/**
 * The clients of the office. Their vehicles are saved with them, through VehicleService.
 */
class ClientService
{
    public function __construct(
        protected PaginationService $paginationService,
        protected VehicleService $vehicleService,
    ) {}

    /**
     * One page of clients, newest first.
     */
    public function getAll(bool $includeArchived = false, ?string $search = null, bool $onlyFollowUpDue = false): LengthAwarePaginator
    {
        return $this->paginationService->paginate(
            $this->filter($includeArchived, $search, $onlyFollowUpDue)->with(['status', 'vehicles'])->latest('client_id')
        );
    }

    /**
     * The clients that match the filters. The pages and the Excel file of the client report both start here, so they always
     * agree. The search looks in the name, phone, email, and the vehicles' plate, make and model.
     *
     * @return Builder<Client>
     */
    public function filter(bool $includeArchived = false, ?string $search = null, bool $onlyFollowUpDue = false): Builder
    {
        $query = Client::query();

        if (! $includeArchived) {
            $query->whereNull('archived_at');
        }

        if ($onlyFollowUpDue) {
            $query->whereDate('follow_up_date', '<=', today());
        }

        if ($search) {
            // Grouped, or the "or" would also cancel the archived filter.
            $query->where(fn ($query) => $query
                ->where('full_name', 'like', '%'.$search.'%')
                ->orWhere('phone', 'like', '%'.$search.'%')
                ->orWhere('email', 'like', '%'.$search.'%')
                ->orWhereHas('vehicles', fn ($query) => $query->whereAny(['plate_number', 'make', 'model'], 'like', '%'.$search.'%')));
        }

        return $query;
    }

    /**
     * Adds a client together with their vehicles, if any were sent. Refused when a plate is already registered.
     */
    public function create(array $data): Client
    {
        // A transaction, so a client is never saved without the vehicles written in the same form.
        return DB::transaction(function () use ($data) {
            $client = Client::create(Arr::except($data, 'vehicles'));
            $this->vehicleService->saveVehicles($client, $data['vehicles'] ?? []);

            return $client->load(['status', 'vehicles']);
        });
    }

    /**
     * Changes the client, and their vehicles when the list was sent. Refused when a plate is already registered, or when a
     * removed vehicle is used by a lead.
     */
    public function update(Client $client, array $data): Client
    {
        // All or nothing: a refused vehicle also undoes the changes to the client.
        return DB::transaction(function () use ($client, $data) {
            $client->update(Arr::except($data, 'vehicles'));

            // Not sent = the vehicles stay as they are. An empty list was sent, and removes all of them.
            if (array_key_exists('vehicles', $data)) {
                $this->vehicleService->saveVehicles($client, $data['vehicles']);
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
