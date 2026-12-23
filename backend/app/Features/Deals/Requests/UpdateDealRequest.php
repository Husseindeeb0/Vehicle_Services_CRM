<?php

namespace App\Features\Deals\Requests;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateDealRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * PATCH: only the fields sent change, and null clears an optional one. The invoice is ticked or unticked; its date
     * is never sent, the system sets it.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'status_id' => ['sometimes', 'required', 'integer', Rule::exists('statuses', 'status_id')->where('type', StatusType::Deal->value)],
            'cancel_reason' => ['sometimes', 'nullable', 'string', 'max:500'],
            'amount' => ['sometimes', 'nullable', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'is_invoice_sent' => ['sometimes', 'required', 'boolean'],
            'expires_at' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }
}
