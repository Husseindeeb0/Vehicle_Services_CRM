<?php

namespace App\Features\Reports\Enums;

/**
 * How the services report groups its numbers.
 */
enum ReportPeriod: string
{
    case Month = 'month';
    case Year = 'year';

    /**
     * How a period is written: 2026-12 or 2026.
     */
    public function format(): string
    {
        return $this === self::Month ? 'Y-m' : 'Y';
    }

    /**
     * How many characters of a saved date (2026-12-25 10:00:00) are the period.
     */
    public function length(): int
    {
        return $this === self::Month ? 7 : 4;
    }
}
