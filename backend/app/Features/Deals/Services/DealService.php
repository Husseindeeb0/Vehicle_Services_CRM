<?php

namespace App\Features\Deals\Services;

use App\Features\Deals\DTOs\UpdateDealData;
use App\Features\Deals\Models\Deal;
use App\Features\Statuses\Enums\StatusKey;
use App\Features\Statuses\Models\Status;
use App\Shared\Pagination\PaginationService;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;

/**
 * Deals: the work after a client agreed. Created only by LeadService (converting a lead), and never deleted.
 */
class DealService
{
    /**
     * Everything DealResource shows, with only the needed columns.
     */
    private const array RELATIONS = [
        'lead:lead_id,client_id,vehicle_id,service_id,sub_service_id',
        'lead.client:client_id,full_name,phone',
        'lead.vehicle:vehicle_id,plate_code,plate_number',
        'lead.service:service_id,name',
        'lead.subService:sub_service_id,name',
        'status:status_id,name,color,system_key',
    ];

    public function __construct(
        private readonly PaginationService $paginationService,
    ) {}

    /**
     * Returns one page of deals, newest first. Every filter is optional.
     *
     * @return LengthAwarePaginator<int, Deal>
     */
    public function getDeals(?string $search, ?int $clientId, ?int $serviceId, ?int $statusId, ?bool $isInvoiceSent): LengthAwarePaginator
    {
        $query = Deal::query()
            // Loaded together, so the list does not run extra queries for each deal (N+1).
            ->with(self::RELATIONS)
            // The client, vehicle and service are saved on the lead.
            ->when($search !== null, fn ($query) => $query->whereHas('lead', fn ($query) => $query->matching($search)))
            ->when($clientId !== null, fn ($query) => $query->whereRelation('lead', 'client_id', $clientId))
            ->when($serviceId !== null, fn ($query) => $query->whereRelation('lead', 'service_id', $serviceId))
            ->when($statusId !== null, fn ($query) => $query->where('status_id', $statusId))
            // A date means sent, no date means not sent.
            ->when($isInvoiceSent !== null, fn ($query) => $query->whereNull('invoice_sent_at', not: $isInvoiceSent))
            ->latest('deal_id');

        return $this->paginationService->paginate($query);
    }

    /**
     * Returns one deal with everything its page shows.
     */
    public function getDeal(Deal $deal): Deal
    {
        return $deal->load(self::RELATIONS);
    }

    /**
     * Changes a deal. Only what was sent changes. Refused when it is cancelled without a reason or after it
     * expired.
     * The lead always stays won, also when the deal is cancelled: the client did agree.
     */
    public function updateDeal(Deal $deal, UpdateDealData $data): Deal
    {
        // Set in memory only. Nothing is saved before the checks.
        $deal->fill($data->fields);

        // Null means the checkbox was not sent.
        if ($data->isInvoiceSent !== null) {
            $this->applyInvoice($deal, $data->isInvoiceSent);
        }

        $this->applyCancellation($deal);

        $deal->save();

        return $deal->load(self::RELATIONS);
    }

    /**
     * Ticked: saves when the invoice was sent. Unticked: clears it.
     */
    private function applyInvoice(Deal $deal, bool $isSent): void
    {
        if (! $isSent) {
            $deal->invoice_sent_at = null;

            return;
        }

        // The form may send an old tick again, which must not change the first date.
        $deal->invoice_sent_at ??= now();
    }

    /**
     * Checks a cancellation, and makes the reason follow the status: a cancelled deal always has one, any other deal never.
     */
    private function applyCancellation(Deal $deal): void
    {
        $isCancelled = Status::query()->whereKey($deal->status_id)->where('system_key', StatusKey::Cancelled)->exists();

        if ($isCancelled) {
            // The service was given and its time is over, so there is nothing left to cancel, and its money must stay in the
            // reports. Only for a new cancellation: the notes of one that is already cancelled can still change.
            if ($deal->isDirty('status_id') && $deal->expires_at?->isBefore(today())) {
                abort(409, 'This deal has expired, so it cannot be cancelled. If the expiry date is wrong, correct it first.');
            }

            // Without it, nobody would know later why the deal stopped.
            if ($deal->cancel_reason === null) {
                abort(409, 'Write the reason why this deal was cancelled.');
            }

            return;
        }

        // A new reason with another status is a mistake. The old one of a reopened deal is only cleared below.
        if ($deal->cancel_reason !== null && $deal->isDirty('cancel_reason')) {
            abort(409, 'Only a cancelled deal has a cancel reason.');
        }

        $deal->cancel_reason = null;
    }
}
