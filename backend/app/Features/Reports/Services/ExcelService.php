<?php

namespace App\Features\Reports\Services;

use App\Features\Reports\DTOs\ExcelSheet;
use DateTimeInterface;
use OpenSpout\Common\Entity\Cell;
use OpenSpout\Common\Entity\Row;
use OpenSpout\Common\Entity\Style\Style;
use OpenSpout\Writer\XLSX\Entity\SheetView;
use OpenSpout\Writer\XLSX\Writer;
use Throwable;

/**
 * Writes an Excel file with the OpenSpout package. Knows nothing about deals, so every report can use it.
 */
class ExcelService
{
    /**
     * Writes the sheets to a temporary file and returns its path. The caller deletes the file.
     *
     * A number with decimals becomes an amount in dollars and a date becomes a real Excel date, so the admin can still
     * add them up and sort them.
     *
     * @param  non-empty-list<ExcelSheet>  $sheets
     */
    public function createFile(array $sheets): string
    {
        // Written completely before anything is sent. If a row fails, the admin gets an error, not half a file.
        $path = tempnam(sys_get_temp_dir(), 'report');
        $writer = new Writer;

        try {
            $writer->openToFile($path);
            foreach ($sheets as $index => $sheet) {
                // A new file already has its first sheet.
                if ($index > 0) {
                    $writer->addNewSheetAndMakeItCurrent();
                }
                $this->writeSheet($writer, $sheet);
            }
            $writer->close();
        } catch (Throwable $exception) {
            // Nobody will download it, so it must not stay on the server.
            @unlink($path);

            throw $exception;
        }

        return $path;
    }

    private function writeSheet(Writer $writer, ExcelSheet $data): void
    {
        // 1. The titles: bold, and they stay visible while scrolling down.
        $sheet = $writer->getCurrentSheet();
        $sheet->setName($data->name);
        $sheet->setSheetView((new SheetView)->withFreezeRow(2));
        foreach (array_values($data->columns) as $index => $width) {
            $sheet->setColumnWidth($width, $index + 1);
        }
        $writer->addRow(Row::fromValuesWithStyle(array_keys($data->columns), new Style(fontBold: true)));

        // 2. The rows go to the file one by one, so a big report does not fill the memory.
        $date = new Style(format: 'yyyy-mm-dd');
        $amount = new Style(format: '"$"#,##0.00');
        foreach ($data->rows as $row) {
            $writer->addRow(new Row(array_map(fn ($value) => Cell::fromValue(
                $value,
                match (true) {
                    $value instanceof DateTimeInterface => $date,
                    is_float($value) => $amount,
                    default => null,
                },
                // Text stays text. Otherwise a note that starts with "=" would run as a formula when the file opens.
                detectFormulas: false,
            ), $row)));
        }
    }
}
