<?php

namespace App\Shared\Pagination;

use Illuminate\Foundation\Http\FormRequest;

/**
 * The request of every paginated list: ?page= and ?search=, both optional.
 *
 * A list without other filters uses it as it is. A list with more filters extends it and adds its own rules:
 * return [...parent::rules(), 'is_active' => [...]];
 */
class PaginatedRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'page' => ['sometimes', 'integer', 'min:1'],
            'search' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }

    /**
     * The text to search for. Null = no search.
     */
    public function search(): ?string
    {
        return $this->validated('search');
    }
}
