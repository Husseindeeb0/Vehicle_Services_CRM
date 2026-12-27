<?php

namespace App\Features\Clients\Requests\Clients;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreClientRequest extends FormRequest
{
    use ValidatesClientVehicles;

    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'full_name' => ['required', 'string', 'max:100'],
            'phone' => ['required', 'string', 'max:20'],
            'email' => ['nullable', 'email', 'max:150'],
            'address' => ['nullable', 'string', 'max:191'],
            'status_id' => ['required', 'integer', Rule::exists('statuses', 'status_id')->where('type', StatusType::Client->value)],
            'follow_up_date' => ['nullable', 'date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            ...$this->vehicleRules(),
        ];
    }
}
