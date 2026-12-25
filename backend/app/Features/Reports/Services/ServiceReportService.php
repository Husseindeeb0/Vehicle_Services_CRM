<?php

namespace App\Features\Reports\Services;

use App\Features\Deals\Models\Deal;
use App\Features\Leads\Models\Lead;
use App\Features\Reports\DTOs\ExcelSheet;
use App\Features\Reports\DTOs\ServiceReportFilters;
use App\Features\Reports\Enums\ReportPeriod;
use App\Features\Reports\Enums\ServiceReportRecords;
use App\Features\ServiceCatalog\Models\Service;
use App\Features\Statuses\Enums\StatusKey;
use DateTimeInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Support\LazyCollection;
use Illuminate\Support\Str;

/**
 * The services report: how many deals or leads each service had in every month or year, and their money. The screen and the
 * Excel file use the same numbers.
 */
class ServiceReportService
{
    /**
     * What the details of a lead need, with only the needed columns.
     */
    private const array LEAD_RELATIONS = [
        'client:client_id,full_name,phone,email',
        'vehicle:vehicle_id,plate_code,plate_number',
        'service:service_id,name',
        'subService:sub_service_id,name',
        'status:status_id,name',
        'lossReason:loss_reason_id,name',
    ];

    public function __construct(
        private readonly ExcelService $excelService,
    ) {}

    /**
     * Returns the totals, every period, and the numbers of each service in each period. The service with the most money
     * comes first. Not paginated: the chart and the totals need all services, and an office has a short list of them.
     *
     * @return array{count: int, amount: string, periods: list<string>, services: list<array<string, mixed>>}
     */
    public function getReport(ServiceReportFilters $filters): array
    {
        $periods = $filters->getPeriods();
        $numbers = $this->getNumbers($filters);

        $services = Service::query()
            ->when($filters->serviceId !== null, fn ($query) => $query->whereKey($filters->serviceId))
            ->orderBy('name')
            ->get(['service_id', 'name', 'is_active'])
            // A service nobody asked for is shown too: that is also an answer. Only an inactive one without numbers is not.
            ->filter(fn (Service $service) => $filters->serviceId !== null || $service->is_active || isset($numbers[$service->service_id]))
            ->map(function (Service $service) use ($periods, $numbers) {
                $ofService = $numbers[$service->service_id] ?? [];

                return [
                    'service_id' => $service->service_id,
                    'name' => $service->name,
                    'count' => array_sum(array_column($ofService, 'count')),
                    'amount' => $this->formatAmount(array_sum(array_column($ofService, 'amount'))),
                    // A period without records is a zero, not a gap: otherwise a drop would not be seen.
                    'periods' => array_map(fn (string $period) => [
                        'period' => $period,
                        'count' => $ofService[$period]['count'] ?? 0,
                        'amount' => $this->formatAmount($ofService[$period]['amount'] ?? 0),
                    ], $periods),
                ];
            })
            // Equal ones stay in the order of their names.
            ->sort(fn (array $a, array $b) => [(float) $b['amount'], $b['count']] <=> [(float) $a['amount'], $a['count']])
            ->values();

        return [
            'count' => $services->sum('count'),
            'amount' => $this->formatAmount($services->sum(fn (array $service) => (float) $service['amount'])),
            'periods' => $periods,
            'services' => $services->all(),
        ];
    }

    /**
     * Writes the report to a temporary Excel file and returns its path. The first sheet is the one that opens, so it has the
     * numbers of the chart: each service in every period, with its clients. Then every deal or lead, and the totals.
     */
    public function createExcelFile(ServiceReportFilters $filters): string
    {
        $report = $this->getReport($filters);
        $countTitle = $filters->records->countTitle();
        $amountTitle = $filters->records->amountTitle();
        $hasReason = $this->hasReason($filters->records);

        // 1. One row for each service in each period. A service without any record would only add rows of zeros.
        $clients = $this->getNames($filters, 'clients.full_name');
        $reasons = $hasReason ? $this->getNames($filters, $filters->records->isDeals() ? 'deals.cancel_reason' : 'loss_reasons.name') : [];
        $byPeriod = [];
        foreach ($report['services'] as $service) {
            if ($service['count'] === 0 && $filters->serviceId === null) {
                continue;
            }
            foreach ($service['periods'] as $period) {
                $byPeriod[] = [
                    $service['name'],
                    $period['period'],
                    $period['count'],
                    (float) $period['amount'],
                    $clients[$service['service_id']][$period['period']] ?? null,
                    ...($hasReason ? [$reasons[$service['service_id']][$period['period']] ?? null] : []),
                ];
            }
        }

        // 2. One row for each service, and the total.
        [$from, $to] = [$report['periods'][0], $report['periods'][count($report['periods']) - 1]];
        $totals = [];
        foreach ($report['services'] as $service) {
            $totals[] = [$service['name'], $from, $to, $service['count'], (float) $service['amount']];
        }
        $totals[] = ['Total', $from, $to, $report['count'], (float) $report['amount']];

        $isMonthly = $filters->period === ReportPeriod::Month;

        return $this->excelService->createFile([
            new ExcelSheet($isMonthly ? 'By month' : 'By year', [
                'Service' => 26,
                $isMonthly ? 'Month' : 'Year' => 12,
                $countTitle => 20,
                $amountTitle => 22,
                'Clients' => 60,
                ...($hasReason ? ['Reasons' => 60] : []),
            ], $byPeriod),
            new ExcelSheet($filters->records->isDeals() ? 'Every deal' : 'Every lead', $this->getDetailColumns($filters->records), $this->getDetailRows($filters)),
            new ExcelSheet('Totals', ['Service' => 26, 'From' => 12, 'To' => 12, $countTitle => 20, $amountTitle => 22], $totals),
        ]);
    }

    /**
     * The different names of a column for each service and period, in one text and the most frequent first:
     * "Rana Itani (2), Ali Haddad". The number is how many deals or leads, when there is more than one.
     *
     * @return array<int, array<string, string>> service ID => period => names
     */
    private function getNames(ServiceReportFilters $filters, string $column): array
    {
        $rows = $this->getRecords($filters)
            ->join('clients', 'clients.client_id', '=', 'leads.client_id')
            ->leftJoin('loss_reasons', 'loss_reasons.loss_reason_id', '=', 'leads.loss_reason_id')
            ->whereNotNull($column)
            ->select('leads.service_id', "{$column} as name")
            ->selectRaw("{$this->getPeriodSql($filters)} AS period, COUNT(*) AS records_count")
            ->groupBy('leads.service_id', 'period', $column)
            ->orderByDesc('records_count')
            ->orderBy($column)
            ->toBase()
            ->get();

        $names = [];
        foreach ($rows as $row) {
            $names[$row->service_id][$row->period][] = $row->records_count > 1 ? "{$row->name} ({$row->records_count})" : $row->name;
        }

        // Excel refuses a file with more than 32,767 characters in one cell.
        return array_map(fn (array $periods) => array_map(fn (array $list) => Str::limit(implode(', ', $list), 32_000), $periods), $names);
    }

    /**
     * The month or year of a record: the first characters of its date. Both values come from our enums, not from the request.
     */
    private function getPeriodSql(ServiceReportFilters $filters): string
    {
        return "SUBSTR({$filters->records->dateColumn()}, 1, {$filters->period->length()})";
    }

    /**
     * Counts and adds up in the database: the records themselves are never loaded for the screen.
     *
     * @return array<int, array<string, array{count: int, amount: float}>> service ID => period => numbers
     */
    private function getNumbers(ServiceReportFilters $filters): array
    {
        $amountColumn = $filters->records->isDeals() ? 'deals.amount' : 'leads.amount';

        $rows = $this->getRecords($filters)
            ->select('leads.service_id')
            ->selectRaw("{$this->getPeriodSql($filters)} AS period, COUNT(*) AS records_count, SUM({$amountColumn}) AS total_amount")
            ->groupBy('leads.service_id', 'period')
            ->toBase()
            ->get();

        $numbers = [];
        foreach ($rows as $row) {
            // A record without an amount counts, with no money.
            $numbers[$row->service_id][$row->period] = ['count' => (int) $row->records_count, 'amount' => (float) $row->total_amount];
        }

        return $numbers;
    }

    /**
     * The deals or leads the report is about. The numbers and the details all start here, so they always agree.
     *
     * @return Builder<Deal>|Builder<Lead>
     */
    private function getRecords(ServiceReportFilters $filters): Builder
    {
        $query = match ($filters->records) {
            // whereDoesntHave and not "!=": the statuses the admin added have an empty key, and "!=" would leave them out.
            ServiceReportRecords::SuccessfulDeals => $this->getDeals()
                ->whereDoesntHave('status', fn ($query) => $query->where('system_key', StatusKey::Cancelled)),
            ServiceReportRecords::CancelledDeals => $this->getDeals()->whereRelation('status', 'system_key', StatusKey::Cancelled),
            ServiceReportRecords::NotRenewedDeals => $this->getDeals()
                ->whereDoesntHave('status', fn ($query) => $query->where('system_key', StatusKey::Cancelled))
                ->where('deals.expires_at', '<', today())
                ->whereNotExists($this->findNewerLead(...)),
            ServiceReportRecords::AllLeads => Lead::query(),
            ServiceReportRecords::LostLeads => Lead::query()->whereRelation('status', 'system_key', StatusKey::Lost),
        };
        $dateColumn = $filters->records->dateColumn();

        return $query
            ->where($dateColumn, '>=', $filters->from)
            ->where($dateColumn, '<', $filters->until)
            ->when($filters->serviceId !== null, fn ($query) => $query->where('leads.service_id', $filters->serviceId));
    }

    /**
     * Deals together with their lead, because the client, car and service are saved on the lead.
     *
     * @return Builder<Deal>
     */
    private function getDeals(): Builder
    {
        return Deal::query()->join('leads', 'leads.lead_id', '=', 'deals.lead_id')->select('deals.*');
    }

    /**
     * A later lead of the same client for the same service and car: the client came back, whatever happened to it then.
     */
    private function findNewerLead(QueryBuilder $query): void
    {
        $query->from('leads as newer')
            ->whereColumn('newer.client_id', 'leads.client_id')
            ->whereColumn('newer.service_id', 'leads.service_id')
            ->whereColumn('newer.created_at', '>', 'leads.created_at')
            // The car is optional. When one of the two has none, nobody can say it was another car.
            ->where(fn (QueryBuilder $query) => $query
                ->whereColumn('newer.vehicle_id', 'leads.vehicle_id')
                ->orWhereNull('newer.vehicle_id')
                ->orWhereNull('leads.vehicle_id'));
    }

    /**
     * @return array<string, int> title => width. getDetailRow gives the values in the same order.
     */
    private function getDetailColumns(ServiceReportRecords $records): array
    {
        return [
            $records->isDeals() ? 'Deal' : 'Lead' => 8,
            'Date' => 12,
            'Client' => 24,
            'Phone' => 16,
            'Email' => 26,
            'Service' => 22,
            'Sub-service' => 20,
            'Plate' => 12,
            'Status' => 20,
            'Amount' => 14,
            ...($records->isDeals() ? ['Expiry date' => 13] : []),
            // Only these two have one.
            ...($this->hasReason($records) ? ['Reason' => 30] : []),
            'Notes' => 40,
        ];
    }

    /**
     * Every deal or lead of the report, newest first. Read in groups of 500 while the file is written, so many records do
     * not fill the memory.
     *
     * @return LazyCollection<int, list<DateTimeInterface|float|int|string|null>>
     */
    private function getDetailRows(ServiceReportFilters $filters): LazyCollection
    {
        $records = $this->getRecords($filters);

        if (! $filters->records->isDeals()) {
            return $records->with(self::LEAD_RELATIONS)->lazyByIdDesc(500, 'lead_id')
                ->map(fn (Lead $lead) => $this->getDetailRow($filters->records, $lead, $lead));
        }

        return $records
            ->with(['status:status_id,name', 'lead' => fn ($query) => $query->with(self::LEAD_RELATIONS)])
            ->lazyByIdDesc(500, 'deals.deal_id', 'deal_id')
            ->map(fn (Deal $deal) => $this->getDetailRow($filters->records, $deal, $deal->lead));
    }

    /**
     * One row of the details, in the order of getDetailColumns.
     *
     * @return list<DateTimeInterface|float|int|string|null>
     */
    private function getDetailRow(ServiceReportRecords $records, Deal|Lead $record, Lead $lead): array
    {
        $vehicle = $lead->vehicle;

        return [
            $record->getKey(),
            $record->created_at,
            $lead->client->full_name,
            // Text, so Excel does not show a long phone number as 9.61E+10.
            $lead->client->phone,
            $lead->client->email,
            $lead->service->name,
            $lead->subService?->name,
            // "B 123456". The letter is optional.
            $vehicle === null ? null : trim("{$vehicle->plate_code} {$vehicle->plate_number}"),
            $record->status->name,
            // Empty stays empty: no amount is not the same as zero.
            $record->amount === null ? null : (float) $record->amount,
            ...($record instanceof Deal ? [$record->expires_at] : []),
            ...($this->hasReason($records) ? [$record instanceof Deal ? $record->cancel_reason : $lead->lossReason?->name] : []),
            $record->notes,
        ];
    }

    private function hasReason(ServiceReportRecords $records): bool
    {
        return $records === ServiceReportRecords::CancelledDeals || $records === ServiceReportRecords::LostLeads;
    }

    /**
     * Amounts are text, as in the other reports.
     */
    private function formatAmount(float|int $amount): string
    {
        return number_format($amount, 2, '.', '');
    }
}
