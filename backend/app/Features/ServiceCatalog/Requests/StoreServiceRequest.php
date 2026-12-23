<?php

namespace App\Features\ServiceCatalog\Requests;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * The service with its sub-services, which are optional.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'name' => ['required', 'string', 'max:100', Rule::unique('services', 'name')],
            'description' => ['nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'boolean'],
            'sub_services' => ['sometimes', 'array', 'max:50'],
            'sub_services.*.name' => ['required', 'string', 'max:100', 'distinct:ignore_case'],
            'sub_services.*.is_active' => ['sometimes', 'boolean'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'name.unique' => 'A service with this name already exists.',
            'sub_services.*.name.required' => 'The name of the sub-service is required.',
            'sub_services.*.name.distinct' => 'This service has two sub-services with the same name.',
        ];
    }
}
