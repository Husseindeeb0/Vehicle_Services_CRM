<?php

namespace App\Features\Leads\Services;

use App\Features\Clients\Models\Client;
use App\Features\Clients\Models\Vehicle;
use App\Features\Deals\Models\Deal;
use App\Features\Leads\DTOs\CreateLeadData;
use App\Features\Leads\DTOs\UpdateLeadData;
use App\Features\Leads\Models\Lead;
use App\Features\LossReasons\Models\LossReason;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\ServiceCatalog\Models\SubService;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\Statuses\Enums\StatusType;
use App\Features\Statuses\Models\Status;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Leads: from the first interest until they are won (converted into a deal) or lost.
 * A lead is open while closed_at is null.
 */
class LeadService
{
    /**
     * Everything LeadResource shows, with only the needed columns.
     */
    private const array RELATIONS = [
        'client:client_id,full_name,phone',
        'vehicle:vehicle_id,plate_code,plate_number',
        'service:service_id,name',
        'subService:sub_service_id,name',
        'status:status_id,name,color,system_key',
        'lossReason:loss_reason_id,name',
        'deal:deal_id,lead_id',
    ];

    public function __construct(
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns one page of leads, newest first. Every filter is optional.
     *
     * @return LengthAwarePaginator<int, Lead>
     */
    public function getLeads(?string $search, ?int $clientId, ?int $serviceId, ?int $statusId, bool $onlyOverdue): LengthAwarePaginator
    {
        $query = Lead::query()
            // Loaded together, so the list does not run extra queries for each lead (N+1).
            ->with(self::RELATIONS)
            // The search conditions are grouped, or their "or" would also cancel the other filters.
            ->when($search !== null, fn ($query) => $query->where(
                fn ($query) => $query
                    ->whereRelation('client', 'full_name', 'like', '%'.$search.'%')
                    ->orWhereRelation('client', 'phone', 'like', '%'.$search.'%')
                    ->orWhereRelation('vehicle', 'plate_number', 'like', '%'.$search.'%'),
            ))
            ->when($clientId !== null, fn ($query) => $query->where('client_id', $clientId))
            ->when($serviceId !== null, fn ($query) => $query->where('service_id', $serviceId))
            ->when($statusId !== null, fn ($query) => $query->where('status_id', $statusId))
            // A closed lead is never late, whatever its due date was.
            ->when($onlyOverdue, fn ($query) => $query->whereNull('closed_at')->whereDate('due_date', '<', today()))
            ->latest('lead_id');

        return $this->paginationService->paginate($query);
    }

    /**
     * Returns one lead with everything its page shows.
     */
    public function getLead(Lead $lead): Lead
    {
        return $lead->load(self::RELATIONS);
    }

    /**
     * Adds a lead. Refused for a blocked or archived client, and when a rule in saveLead is broken.
     */
    public function createLead(CreateLeadData $data): Lead
    {
        return DB::transaction(function () use ($data) {
            $client = $this->lockClient($data->clientId);
            $this->refuseUnavailableClient($client, 'a lead cannot be added');

            $lead = new Lead([
                'client_id' => $data->clientId,
                'vehicle_id' => $data->vehicleId,
                'service_id' => $data->serviceId,
                'sub_service_id' => $data->subServiceId,
                'status_id' => $data->statusId ?? $this->getDefaultStatusId(StatusType::Lead),
                'loss_reason_id' => $data->lossReasonId,
                'amount' => $data->amount,
                'due_date' => $data->dueDate,
                'notes' => $data->notes,
            ]);

            return $this->saveLead($lead, $client);
        });
    }

    /**
     * Changes a lead. Only what was sent changes. A new status can also close it as lost, or open a lost one again.
     * Refused for a won lead (except its notes), and when a rule in saveLead is broken.
     */
    public function updateLead(Lead $lead, UpdateLeadData $data): Lead
    {
        return DB::transaction(function () use ($lead, $data) {
            $client = $this->lockClient($lead->client_id);
            // Read again after the lock: another request may have just converted this lead.
            $lead->refresh();
            $isWon = $lead->status->system_key === StatusKey::Won;

            // Set in memory only, to see what would really change. Nothing is saved before all checks.
            $lead->fill($data->fields);

            // The deal took over, so the lead stays as it was when it was won. The form may send the same values again.
            if ($isWon && array_diff(array_keys($lead->getDirty()), ['notes']) !== []) {
                abort(409, 'This lead was converted to a deal, so only its notes can be changed. Edit the deal instead.');
            }

            // The old sub-service belongs to the old service, so it is not kept with a new one.
            if ($lead->isDirty('service_id') && ! array_key_exists('sub_service_id', $data->fields)) {
                $lead->sub_service_id = null;
            }

            return $this->saveLead($lead, $client);
        });
    }

    /**
     * Turns an open lead into a deal: creates the deal with the lead's amount, and closes the lead as won.
     * Refused when it was already converted, when it is lost, and for a blocked or archived client.
     */
    public function convertLead(Lead $lead): Lead
    {
        // All or nothing: never a won lead without a deal, or a deal whose lead is still open.
        return DB::transaction(function () use ($lead) {
            $client = $this->lockClient($lead->client_id);
            // Read again after the lock, so a double click does not convert the lead twice.
            $lead->refresh();

            if ($lead->status->system_key === StatusKey::Won) {
                abort(409, 'This lead was already converted to a deal.');
            }

            // Reopening first also clears the loss reason, and checks the lead again.
            if ($lead->status->system_key === StatusKey::Lost) {
                abort(409, 'This lead is lost. Reopen it by giving it another status, then convert it.');
            }

            $this->refuseUnavailableClient($client, 'the lead cannot be converted to a deal');

            Deal::create([
                'lead_id' => $lead->lead_id,
                'status_id' => $this->getDefaultStatusId(StatusType::Deal),
                'amount' => $lead->amount,
            ]);

            $lead->update([
                'status_id' => Status::query()->where('system_key', StatusKey::Won)->valueOrFail('status_id'),
                'closed_at' => now(),
            ]);

            return $lead->load(self::RELATIONS);
        });
    }

    /**
     * Deletes a lead that was added by mistake. Refused when it has a deal, or a WhatsApp message was sent from it.
     */
    public function deleteLead(Lead $lead): void
    {
        // Every deal needs its lead: the client, vehicle and service are saved there.
        if ($lead->deal()->exists()) {
            abort(409, 'This lead was converted to a deal, so it cannot be deleted.');
        }

        // A sent message is history. If it was confirmed by mistake, undoing it also allows deleting the lead.
        $messages = $lead->whatsappMessages()->count();
        if ($messages > 0) {
            $sent = $messages.' WhatsApp '.Str::plural('message', $messages).' '.($messages === 1 ? 'was' : 'were');
            abort(409, "{$sent} sent from this lead, so it cannot be deleted. Mark it as lost instead.");
        }

        $lead->delete();
    }

    /**
     * Checks a new or changed lead and saves it. The caller must have locked the client, in a transaction.
     * Each check runs only when its values changed, so an old lead can still be edited after its service was
     * deactivated.
     */
    private function saveLead(Lead $lead, Client $client): Lead
    {
        // 1. The service and vehicle fit.
        if ($lead->isDirty(['service_id', 'sub_service_id'])) {
            $this->checkService($lead);
        }
        if ($lead->isDirty('vehicle_id') && $lead->vehicle_id !== null) {
            $this->checkVehicle($lead, $client);
        }

        // 2. The status decides whether the lead is open or closed.
        $this->applyStatus($lead, $client);

        // 3. An open lead must be the only one of its kind.
        if ($lead->closed_at === null && $lead->isDirty(['vehicle_id', 'service_id', 'sub_service_id', 'closed_at'])) {
            $this->refuseSecondOpenLead($lead, $client);
        }

        $lead->save();

        return $lead->load(self::RELATIONS);
    }

    /**
     * The service must be active. If it has sub-services, one of them must be chosen, and it must be active too.
     */
    private function checkService(Lead $lead): void
    {
        $service = Service::query()->with('subServices')->findOrFail($lead->service_id);

        if ($lead->isDirty('service_id') && ! $service->is_active) {
            abort(409, "\"{$service->name}\" is inactive, so it cannot be chosen for a lead.");
        }

        if ($lead->sub_service_id === null) {
            // "Insurance" alone does not say which one the client wants. Inactive sub-services cannot be chosen, so a
            // service with only those counts as one without.
            if ($service->subServices->contains('is_active', true)) {
                abort(409, "\"{$service->name}\" has sub-services. Choose one of them.");
            }

            return;
        }

        $subService = $service->subServices->find($lead->sub_service_id);
        if ($subService === null) {
            abort(409, "This sub-service does not belong to \"{$service->name}\".");
        }

        if (! $subService->is_active) {
            abort(409, "\"{$subService->name}\" is inactive, so it cannot be chosen for a lead.");
        }
    }

    /**
     * The vehicle must belong to the lead's client.
     */
    private function checkVehicle(Lead $lead, Client $client): void
    {
        if (! $client->vehicles()->whereKey($lead->vehicle_id)->exists()) {
            abort(409, "This vehicle does not belong to \"{$client->full_name}\".");
        }
    }

    /**
     * Makes closed_at and the loss reason follow the status. Lost: closed, with a reason. Won: only by converting.
     * Any other status: open, without a reason.
     */
    private function applyStatus(Lead $lead, Client $client): void
    {
        $status = Status::query()->findOrFail($lead->status_id);

        // Won without a deal would be a lead nobody works on. An already won lead only gets here to save its notes.
        if ($status->system_key === StatusKey::Won) {
            if ($lead->isDirty('status_id')) {
                abort(409, "A lead becomes \"{$status->name}\" only by converting it to a deal.");
            }

            return;
        }

        if ($status->system_key === StatusKey::Lost) {
            if ($lead->loss_reason_id === null) {
                abort(409, 'Choose the reason why this lead was lost.');
            }
            // Also when the service changed: the reason may only fit the old one.
            if ($lead->isDirty(['loss_reason_id', 'service_id'])) {
                $this->checkLossReason($lead);
            }
            // A lead that was already lost keeps its first date.
            $lead->closed_at ??= now();

            return;
        }

        // A new reason with an open status is a mistake. The old reason of a reopened lead is only cleared below.
        if ($lead->loss_reason_id !== null && $lead->isDirty('loss_reason_id')) {
            abort(409, 'Only a lost lead has a loss reason.');
        }

        // Opening a lost lead again is like adding one, so the client must be available.
        if ($lead->closed_at !== null) {
            $this->refuseUnavailableClient($client, 'the lead cannot be reopened');
        }

        $lead->loss_reason_id = null;
        $lead->closed_at = null;
    }

    /**
     * The reason must fit the lead's service, or be general. A newly chosen one must also be active.
     */
    private function checkLossReason(Lead $lead): void
    {
        $reason = LossReason::query()->findOrFail($lead->loss_reason_id);

        if ($reason->service_id !== null && $reason->service_id !== (int) $lead->service_id) {
            abort(409, "The reason \"{$reason->name}\" is for another service. Choose another reason.");
        }

        if ($lead->isDirty('loss_reason_id') && ! $reason->is_active) {
            abort(409, "The reason \"{$reason->name}\" is inactive. Choose another reason.");
        }
    }

    /**
     * Refuses a second open lead for the same vehicle, service and sub-service: it would be the same work twice.
     * Closed leads do not count, so next year's renewal is a new lead. Without a vehicle, the client is compared.
     */
    private function refuseSecondOpenLead(Lead $lead, Client $client): void
    {
        $exists = Lead::query()
            ->whereNull('closed_at')
            ->where('client_id', $lead->client_id)
            // where() with null becomes "is null", so an empty vehicle or sub-service is compared too.
            ->where('vehicle_id', $lead->vehicle_id)
            ->where('service_id', $lead->service_id)
            ->where('sub_service_id', $lead->sub_service_id)
            // An existing lead is never compared with itself.
            ->when($lead->exists, fn ($query) => $query->whereKeyNot($lead->getKey()))
            ->exists();

        if (! $exists) {
            return;
        }

        // The most exact name: "Compulsory" instead of "Insurance", when the lead has a sub-service.
        $service = $lead->sub_service_id === null
            ? Service::query()->whereKey($lead->service_id)->valueOrFail('name')
            : SubService::query()->whereKey($lead->sub_service_id)->valueOrFail('name');

        if ($lead->vehicle_id === null) {
            abort(409, "\"{$client->full_name}\" already has an open lead for \"{$service}\" without a vehicle. Continue with it, or choose a vehicle.");
        }

        $vehicle = Vehicle::query()->findOrFail($lead->vehicle_id);
        $plate = trim("{$vehicle->plate_code} {$vehicle->plate_number}");
        abort(409, "The vehicle {$plate} already has an open lead for \"{$service}\". Continue with it, or close it first.");
    }

    /**
     * Reads the client and makes other changes to this client's leads wait until this transaction ends. Without it,
     * two requests at the same moment could both pass a check and both save.
     */
    private function lockClient(int $clientId): Client
    {
        return Client::query()->with('status')->lockForUpdate()->findOrFail($clientId);
    }

    /**
     * Refuses a blocked or archived client. $result completes the message, such as "a lead cannot be added".
     */
    private function refuseUnavailableClient(Client $client, string $result): void
    {
        if ($client->status->system_key === StatusKey::Blocked) {
            abort(409, "\"{$client->full_name}\" is blocked, so {$result}.");
        }

        if ($client->archived_at !== null) {
            abort(409, "\"{$client->full_name}\" is archived, so {$result}.");
        }
    }

    /**
     * Every type always has exactly one default (see StatusService).
     */
    private function getDefaultStatusId(StatusType $type): int
    {
        return Status::query()->where('type', $type)->where('is_default', true)->valueOrFail('status_id');
    }
}
