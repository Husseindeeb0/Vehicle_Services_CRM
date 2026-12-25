<?php

namespace App\Features\Reports\DTOs;

use DateTimeInterface;

/**
 * One sheet of an Excel file.
 */
final readonly class ExcelSheet
{
    /**
     * @param  array<string, int>  $columns  title => width
     * @param  iterable<list<DateTimeInterface|float|int|string|null>>  $rows  the values in the order of the columns
     */
    public function __construct(
        public string $name,
        public array $columns,
        public iterable $rows,
    ) {}
}
