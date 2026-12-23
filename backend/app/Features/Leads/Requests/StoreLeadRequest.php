<?php

namespace App\Features\Leads\Requests;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreLeadRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Without a status, the lead gets the default one. How the values fit together (this vehicle of this client, this
     * sub-service of this service) is checked in LeadService.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'client_id' => ['required', 'integer', Rule::exists('clients', 'client_id')],
            'vehicle_id' => ['nullable', 'integer', Rule::exists('vehicles', 'vehicle_id')],
            'service_id' => ['required', 'integer', Rule::exists('services', 'service_id')],
            'sub_service_id' => ['nullable', 'integer', Rule::exists('sub_services', 'sub_service_id')],
            'status_id' => ['sometimes', 'integer', Rule::exists('statuses', 'status_id')->where('type', StatusType::Lead->value)],
            'loss_reason_id' => ['nullable', 'integer', Rule::exists('loss_reasons', 'loss_reason_id')],
            'amount' => ['nullable', 'decimal:0,2', 'min:0', 'max:99999999.99'],
            'due_date' => ['nullable', 'date_format:Y-m-d'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
