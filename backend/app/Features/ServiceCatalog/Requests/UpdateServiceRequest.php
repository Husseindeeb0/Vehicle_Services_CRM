<?php

namespace App\Features\ServiceCatalog\Requests;

use App\Features\ServiceCatalog\Models\Service;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateServiceRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * PATCH: only the fields sent change. sub_services, when sent, is the whole list: with an ID = keep and edit,
     * without an ID = add, left out of the list = remove.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Service $service */
        $service = $this->route('service');

        return [
            'name' => ['sometimes', 'required', 'string', 'max:100', Rule::unique('services', 'name')->ignore($service)],
            'description' => ['sometimes', 'nullable', 'string', 'max:2000'],
            'is_active' => ['sometimes', 'required', 'boolean'],
            'sub_services' => ['sometimes', 'array', 'max:50'],
            // Only this service's own sub-services, so another service's one can never be changed or taken.
            'sub_services.*.sub_service_id' => ['nullable', 'integer', 'distinct', Rule::in($service->subServices()->pluck('sub_service_id'))],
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
            'sub_services.*.sub_service_id.in' => 'This sub-service does not belong to this service.',
            'sub_services.*.name.required' => 'The name of the sub-service is required.',
            'sub_services.*.name.distinct' => 'This service has two sub-services with the same name.',
        ];
    }
}
