<?php

namespace App\Features\Reports\DTOs;

use App\Features\Reports\Enums\ReportPeriod;
use App\Features\Reports\Enums\ServiceReportRecords;
use App\Features\Reports\Requests\ServiceReportRequest;
use Carbon\CarbonImmutable;

/**
 * What the services report is about. Without dates it is the last 12 months, this one included.
 */
final readonly class ServiceReportFilters
{
    /**
     * @param  CarbonImmutable  $from  the first day of the first period
     * @param  CarbonImmutable  $until  the first day after the last period
     */
    public function __construct(
        public ServiceReportRecords $records,
        public ReportPeriod $period,
        public CarbonImmutable $from,
        public CarbonImmutable $until,
        public ?int $serviceId,
    ) {}

    public static function fromRequest(ServiceReportRequest $request): self
    {
        $period = $request->enum('period', ReportPeriod::class) ?? ReportPeriod::Month;
        $to = $request->filled('to') ? CarbonImmutable::parse($request->validated('to').'-01') : CarbonImmutable::today()->startOfMonth();
        $from = $request->filled('from') ? CarbonImmutable::parse($request->validated('from').'-01') : $to->subMonths(11);

        return new self(
            records: $request->enum('records', ServiceReportRecords::class) ?? ServiceReportRecords::SuccessfulDeals,
            period: $period,
            // By year the first and last years are always whole. A half year next to whole ones would look like a drop.
            from: $period === ReportPeriod::Year ? $from->startOfYear() : $from,
            until: $period === ReportPeriod::Year ? $to->startOfYear()->addYear() : $to->addMonth(),
            serviceId: $request->filled('service_id') ? $request->integer('service_id') : null,
        );
    }

    /**
     * Every month or year of the report, also the ones without any record.
     *
     * @return list<string>
     */
    public function getPeriods(): array
    {
        $periods = [];
        for ($day = $this->from; $day->isBefore($this->until); $day = $day->add(1, $this->period->value)) {
            $periods[] = $day->format($this->period->format());
        }

        return $periods;
    }
}
