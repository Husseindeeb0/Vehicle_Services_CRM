<?php

namespace App\Features\Statuses\Requests;

use App\Features\Statuses\Enums\StatusType;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class IndexStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Optional ?type=client, lead or deal.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'type' => ['sometimes', 'nullable', Rule::enum(StatusType::class)],
        ];
    }

    public function type(): ?StatusType
    {
        return $this->enum('type', StatusType::class);
    }
}
