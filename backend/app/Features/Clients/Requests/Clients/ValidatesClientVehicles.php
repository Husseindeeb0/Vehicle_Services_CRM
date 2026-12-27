<?php

namespace App\Features\Clients\Requests\Clients;

/**
 * The vehicles inside the client's form, the same for adding and editing a client.
 */
trait ValidatesClientVehicles
{
    /**
     * The limits are the sizes of the database columns.
     *
     * @return array<string, mixed>
     */
    protected function vehicleRules(): array
    {
        return [
            'vehicles' => ['sometimes', 'array', 'max:100'],
            'vehicles.*.plate_code' => ['nullable', 'string', 'max:5'],
            'vehicles.*.plate_number' => ['required', 'string', 'max:10'],
            'vehicles.*.make' => ['nullable', 'string', 'max:50'],
            'vehicles.*.model' => ['nullable', 'string', 'max:50'],
            'vehicles.*.year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vehicles.*.color' => ['nullable', 'string', 'max:30'],
            'vehicles.*.notes' => ['nullable', 'string', 'max:2000'],
        ];
    }

    /**
     * Without these names, a message would say "The vehicles.0.plate_number field is required."
     *
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'vehicles.*.plate_code' => 'plate code',
            'vehicles.*.plate_number' => 'plate number',
            'vehicles.*.make' => 'make',
            'vehicles.*.model' => 'model',
            'vehicles.*.year' => 'year',
            'vehicles.*.color' => 'color',
            'vehicles.*.notes' => 'notes',
        ];
    }
}
