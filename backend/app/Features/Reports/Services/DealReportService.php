<?php

namespace App\Features\Reports\Services;

use App\Features\Deals\Models\Deal;
use App\Features\Reports\DTOs\DealReportFilters;
use App\Features\Reports\DTOs\ExcelSheet;
use App\Features\Statuses\Enums\StatusKey;
use App\Shared\Pagination\PaginationService;
use DateTimeInterface;
use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;

/**
 * The deals report: the same filtered deals as pages for the screen, as totals, and as an Excel file.
 */
class DealReportService
{
    /**
     * Everything the report shows, with only the needed columns.
     */
    private const array RELATIONS = [
        'lead:lead_id,client_id,vehicle_id,service_id,sub_service_id,created_at',
        'lead.client:client_id,full_name,phone,email',
        'lead.vehicle:vehicle_id,plate_code,plate_number,make,model,year',
        'lead.service:service_id,name',
        'lead.subService:sub_service_id,name',
        'status:status_id,name,color,system_key',
    ];

    /**
     * Title => width. getExcelRow gives the values in the same order.
     */
    private const array EXCEL_COLUMNS = [
        'Deal' => 8,
        'Deal date' => 12,
        'Client' => 24,
        'Phone' => 16,
        'Email' => 26,
        'Service' => 22,
        'Sub-service' => 20,
        'Plate' => 12,
        'Car make' => 14,
        'Car model' => 14,
        'Car year' => 10,
        'Status' => 20,
        'Cancel reason' => 30,
        'Amount' => 14,
        'Invoice sent' => 13,
        'Invoice date' => 13,
        'Expiry date' => 13,
        'Lead date' => 12,
        'Notes' => 40,
    ];

    public function __construct(
        private readonly PaginationService $paginationService,
        private readonly ExcelService $excelService,
    ) {}

    /**
     * Returns one page of the deals that match the filters, newest first.
     *
     * @return LengthAwarePaginator<int, Deal>
     */
    public function getDeals(DealReportFilters $filters): LengthAwarePaginator
    {
        // Relations are loaded together, so the list does not run extra queries for each deal (N+1).
        return $this->paginationService->paginate($this->filter($filters)->with(self::RELATIONS)->latest('deal_id'));
    }

    /**
     * Returns the totals of all matching deals, not only of one page. Amounts are text, so no cents are lost.
     *
     * @return array{deals_count: int, total_amount: string, not_invoiced_amount: string}
     */
    public function getSummary(DealReportFilters $filters): array
    {
        // The money of a cancelled deal never comes, so it does not count. whereDoesntHave and not "!=": the statuses the
        // admin added have an empty key, and "!=" would leave their deals out too.
        $notCancelled = $this->filter($filters)
            ->whereDoesntHave('status', fn ($query) => $query->where('system_key', StatusKey::Cancelled));

        return [
            'deals_count' => $this->filter($filters)->count(),
            'total_amount' => $this->formatSum($notCancelled->clone()),
            'not_invoiced_amount' => $this->formatSum($notCancelled->clone()->whereNull('invoice_sent_at')),
        ];
    }

    /**
     * Writes all matching deals, not only one page, to a temporary Excel file and returns its path.
     */
    public function createExcelFile(DealReportFilters $filters): string
    {
        return $this->excelService->createFile([$this->getExcelSheet($filters)]);
    }

    /**
     * All matching deals as one sheet. The client report has the same sheet, for the deals of one client.
     */
    public function getExcelSheet(DealReportFilters $filters): ExcelSheet
    {
        // Read in groups of 500 while the file is written, newest first, so many deals do not fill the memory.
        $deals = $this->filter($filters)->with(self::RELATIONS)->lazyByIdDesc(500, 'deal_id');

        return new ExcelSheet('Deals', self::EXCEL_COLUMNS, $deals->map($this->getExcelRow(...)));
    }

    /**
     * The deals that match the filters. The screen, the totals and the file all start here, so they always agree.
     *
     * @return Builder<Deal>
     */
    private function filter(DealReportFilters $filters): Builder
    {
        $dateColumn = $filters->dateType->column();

        return Deal::query()
            ->when($filters->dateFrom !== null, fn ($query) => $query->where($dateColumn, '>=', $filters->dateFrom))
            // Before the next day, and not "<=": some of these columns also have a time, and the last day counts as a
            // whole.
            ->when($filters->dateTo !== null, fn ($query) => $query->where($dateColumn, '<', $filters->dateTo->addDay()))
            // The client and service are saved on the lead.
            ->when($filters->clientId !== null, fn ($query) => $query->whereRelation('lead', 'client_id', $filters->clientId))
            ->when($filters->serviceId !== null, fn ($query) => $query->whereRelation('lead', 'service_id', $filters->serviceId))
            ->when($filters->statusId !== null, fn ($query) => $query->where('status_id', $filters->statusId))
            // A date means sent, no date means not sent.
            ->when($filters->isInvoiceSent !== null, fn ($query) => $query->whereNull('invoice_sent_at', not: $filters->isInvoiceSent));
    }

    /**
     * @param  Builder<Deal>  $query
     */
    private function formatSum(Builder $query): string
    {
        return number_format((float) $query->sum('amount'), 2, '.', '');
    }

    /**
     * One row of the file, in the order of EXCEL_COLUMNS.
     *
     * @return list<DateTimeInterface|float|int|string|null>
     */
    private function getExcelRow(Deal $deal): array
    {
        $lead = $deal->lead;
        $vehicle = $lead->vehicle;

        return [
            $deal->deal_id,
            $deal->created_at,
            $lead->client->full_name,
            // Text, so Excel does not show a long phone number as 9.61E+10.
            $lead->client->phone,
            $lead->client->email,
            $lead->service->name,
            $lead->subService?->name,
            // "B 123456". The letter is optional.
            $vehicle === null ? null : trim("{$vehicle->plate_code} {$vehicle->plate_number}"),
            $vehicle?->make,
            $vehicle?->model,
            $vehicle?->year,
            $deal->status->name,
            $deal->cancel_reason,
            // A number, so it can be added up. Empty stays empty: no amount is not the same as zero.
            $deal->amount === null ? null : (float) $deal->amount,
            $deal->invoice_sent_at === null ? 'No' : 'Yes',
            $deal->invoice_sent_at,
            $deal->expires_at,
            $lead->created_at,
            $deal->notes,
        ];
    }
}
