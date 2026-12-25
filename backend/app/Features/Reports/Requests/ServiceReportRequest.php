<?php

namespace App\Features\Reports\Requests;

use App\Features\Reports\DTOs\ServiceReportFilters;
use App\Features\Reports\Enums\ReportPeriod;
use App\Features\Reports\Enums\ServiceReportRecords;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Validator;

class ServiceReportRequest extends FormRequest
{
    /**
     * More bars than this cannot be read, and a very long range would only make the server work for nothing.
     */
    private const int MAX_PERIODS = 60;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * All optional: ?records= (what is counted), ?period= (month or year), ?from= and ?to= (months such as 2026-12, both
     * included) and ?service_id=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'records' => ['sometimes', 'nullable', Rule::enum(ServiceReportRecords::class)],
            'period' => ['sometimes', 'nullable', Rule::enum(ReportPeriod::class)],
            'from' => ['sometimes', 'nullable', 'date_format:Y-m', 'after_or_equal:2000-01'],
            'to' => ['sometimes', 'nullable', 'date_format:Y-m', 'after_or_equal:2000-01', 'before:2100-01'],
            'service_id' => ['sometimes', 'nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * Checked on the finished filters, because a date that was not sent has a default.
     *
     * @return list<callable>
     */
    public function after(): array
    {
        return [function (Validator $validator) {
            if ($validator->errors()->isNotEmpty()) {
                return;
            }

            $count = count(ServiceReportFilters::fromRequest($this)->getPeriods());
            if ($count === 0) {
                $validator->errors()->add('to', 'The "to" date must be the same as the "from" date or after it.');
            } elseif ($count > self::MAX_PERIODS) {
                $validator->errors()->add('to', 'This period is too long. Choose at most 5 years, or show the report by year.');
            }
        }];
    }
}
