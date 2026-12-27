<?php

namespace App\Features\Clients\Requests\Clients;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClientRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => ['sometimes', 'string', 'max:100'],
            'phone' => ['sometimes', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:191'],
            'status_id' => ['sometimes', 'integer', Rule::exists('statuses', 'status_id')->where('type', StatusType::Client->value)],
            'follow_up_date' => ['nullable', 'date'],
            'vehicles' => ['sometimes', 'array'],
            'vehicles.*.vehicle_id' => ['nullable', 'integer', Rule::exists('vehicles', 'vehicle_id')->where('client_id', $this->route('client')->client_id)],
            'vehicles.*.plate_code' => ['nullable', 'string', 'max:10'],
            'vehicles.*.plate_number' => ['required', 'string', 'max:20'],
            'vehicles.*.make' => ['nullable', 'string', 'max:50'],
            'vehicles.*.model' => ['nullable', 'string', 'max:50'],
            'vehicles.*.year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vehicles.*.color' => ['nullable', 'string', 'max:30'],
            'vehicles.*.notes' => ['nullable', 'string'],
            'notes' => ['nullable', 'string', 'max:2000'],
        ];
    }
}
