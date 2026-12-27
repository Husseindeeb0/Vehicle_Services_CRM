<?php

namespace App\Features\Clients\Requests\Clients;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateClientRequest extends FormRequest
{
    use ValidatesClientVehicles;

    public function authorize(): bool
    {
        return true;
    }

    /**
     * Only the fields sent change. vehicles, when sent, is the whole list: with an ID = keep and edit, without an ID = add,
     * left out of the list = remove.
     */
    public function rules(): array
    {
        return [
            'full_name' => ['sometimes', 'string', 'max:100'],
            'phone' => ['sometimes', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:191'],
            'status_id' => ['sometimes', 'integer', Rule::exists('statuses', 'status_id')->where('type', StatusType::Client->value)],
            'follow_up_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            ...$this->vehicleRules(),
            // Only this client's own vehicles, so another client's vehicle can never be changed or taken.
            'vehicles.*.vehicle_id' => ['nullable', 'integer', 'distinct', Rule::in($this->route('client')->vehicles()->pluck('vehicle_id'))],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'vehicles.*.vehicle_id.in' => 'This vehicle does not belong to this client.',
        ];
    }
}
