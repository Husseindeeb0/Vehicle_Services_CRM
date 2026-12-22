<?php

namespace App\Features\Statuses\Services;

use App\Features\Statuses\DTOs\CreateStatusData;
use App\Features\Statuses\DTOs\DeleteStatusData;
use App\Features\Statuses\DTOs\UpdateStatusData;
use App\Features\Statuses\Enums\StatusType;
use App\Features\Statuses\Models\Status;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class StatusService
{
    public function __construct(
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns all statuses, or only those of one type (client, lead or deal).
     * It is a short list, so it is not paginated.
     *
     * @return Collection<int, Status>
     */
    public function getStatuses(?StatusType $type): Collection
    {
        return Status::query()
            // Filter only when a type was sent.
            ->when($type !== null, fn ($query) => $query->where('type', $type))
            ->orderBy('status_id')
            ->get();
    }

    /**
     * Returns one page of the clients, leads or deals that have this status, newest first.
     * The admin sees them before deleting the status, to choose their new one.
     *
     * @return LengthAwarePaginator<int, Model>
     */
    public function getStatusRecords(Status $status, ?string $search): LengthAwarePaginator
    {
        // Where to find the lead and the client, starting from the record itself:
        // a client is the client, a lead has a client, a deal reaches both through its lead.
        [$leadPath, $clientPath] = match ($status->type) {
            StatusType::Client => [null, null],
            StatusType::Lead => ['', 'client'],
            StatusType::Deal => ['lead.', 'lead.client'],
        };

        // Only the records that have this status.
        $query = $status->records()->getQuery();

        // Leads and deals also show their client, service and vehicle. Loaded together here, so the list does not
        // run extra queries for each row (N+1).
        if ($leadPath !== null) {
            $query->with([
                $leadPath.'client:client_id,full_name',
                $leadPath.'service:service_id,name',
                $leadPath.'vehicle:vehicle_id,plate_code,plate_number',
            ]);
        }

        // Search by the client's name: in the clients table itself, or through the relation for leads and deals.
        if ($search !== null) {
            $clientPath === null
                ? $query->where('full_name', 'like', '%'.$search.'%')
                : $query->whereRelation($clientPath, 'full_name', 'like', '%'.$search.'%');
        }

        // Newest first. The ID column has another name in each table (client_id, lead_id, deal_id).
        $query->latest($query->getModel()->getKeyName());

        return $this->paginationService->paginate($query);
    }

    /**
     * Adds a status. It never gets a system_key: only the seeder creates system statuses.
     */
    public function createStatus(CreateStatusData $data): Status
    {
        // A transaction, so the type is never left without a default if the second step fails.
        return DB::transaction(function () use ($data) {
            // The new status becomes the default, so the current one stops being it.
            if ($data->isDefault) {
                $this->removeDefault($data->type);
            }

            return Status::create([
                'type' => $data->type,
                'name' => $data->name,
                'color' => $data->color,
                'is_default' => $data->isDefault,
            ]);
        });
    }

    /**
     * Changes the name or color, or makes the status the default. Only what was sent changes.
     * A new default does not change existing records: it is only used for new ones.
     */
    public function updateStatus(Status $status, UpdateStatusData $data): Status
    {
        // Refuse a system status as the default, or every new client could start as Blocked.
        if ($data->makeDefault && $status->system_key !== null) {
            abort(409, "\"{$status->name}\" is a system status, so it cannot be the default.");
        }

        // A transaction, so the type is never left without a default if a step fails.
        return DB::transaction(function () use ($status, $data) {
            $status->fill($data->fields);

            // Take the default from the current one, unless this status already is the default.
            if ($data->makeDefault && ! $status->is_default) {
                $this->removeDefault($status->type);
                $status->is_default = true;
            }

            $status->save();

            return $status;
        });
    }

    /**
     * Moves the status's records to the new statuses the admin chose, then deletes the status.
     * Refused for system statuses, for the default, and when a record is left without a new status.
     */
    public function deleteStatus(Status $status, DeleteStatusData $data): void
    {
        // The code relies on system statuses (blocked, won, lost, cancelled), so they must always exist.
        if ($status->system_key !== null) {
            abort(409, "\"{$status->name}\" is a system status, so it cannot be deleted. You can rename it instead.");
        }

        // Without a default, new records of this type would have no status.
        if ($status->is_default) {
            abort(409, "\"{$status->name}\" is the default status for new {$status->type->value}s. Make another status the default first.");
        }

        // All or nothing: abort() inside the transaction also undoes the records already moved.
        DB::transaction(function () use ($status, $data) {
            // 1. Move the records the admin chose one by one, with one query for each new status.
            foreach ($data->recordIdsByStatus as $newStatusId => $recordIds) {
                $moved = $status->records()->whereKey($recordIds)->update(['status_id' => $newStatusId]);

                // Fewer moved than sent: some no longer have this status, so the admin's list is out of date.
                if ($moved !== count($recordIds)) {
                    abort(409, "Some of these {$status->type->value}s no longer have this status. Reload the list and try again.");
                }
            }

            // 2. Move all the rest to the one status chosen for them ("change all to").
            if ($data->replacementStatusId !== null) {
                $status->records()->update(['status_id' => $data->replacementStatusId]);
            }

            // 3. Records still using the status means the admin did not choose a new one for them.
            $left = $status->records()->count();
            if ($left > 0) {
                $records = $left.' '.Str::plural($status->type->value, $left);
                abort(409, "\"{$status->name}\" cannot be deleted yet: {$records} still without a new status.");
            }

            // 4. Nothing uses it anymore.
            $status->delete();
        });
    }

    /**
     * Removes the default mark from the type's current default. The caller must set the new one right after,
     * in the same transaction.
     */
    private function removeDefault(StatusType $type): void
    {
        Status::query()->where('type', $type)->where('is_default', true)->update(['is_default' => false]);
    }
}
