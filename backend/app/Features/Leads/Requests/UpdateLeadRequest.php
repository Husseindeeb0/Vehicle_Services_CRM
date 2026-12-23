<?php

namespace App\Features\Leads\Requests;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * PATCH: only the fields sent change, and null clears an optional one. How the values fit together is checked in
     * LeadService.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'client_id' => ['prohibited'],
            'vehicle_id' => ['sometimes', 'nullable', 'integer', Rule::exists('vehicles', 'vehicle_id')],
            'service_id' => ['sometimes', 'required', 'integer', Rule::exists('services', 'service_id')],
            'sub_service_id' => ['sometimes', 'nullable', 'integer', Rule::exists('sub_services', 'sub_service_id')],
            'status_id' => ['sometimes', 'required', 'integer', Rule::exists('statuses', 'status_id')->where('type', StatusType::Lead->value)],
            'loss_reason_id' => ['sometimes', 'nullable', 'integer', Rule::exists('loss_reasons', 'loss_reason_id')],
            'amount' => ['sometimes', 'nullable', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'due_date' => ['sometimes', 'nullable', 'date_format:Y-m-d'],
            'notes' => ['sometimes', 'nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'client_id.prohibited' => 'The client of a lead cannot be changed. Add a new lead for the other client.',
        ];
    }
}
