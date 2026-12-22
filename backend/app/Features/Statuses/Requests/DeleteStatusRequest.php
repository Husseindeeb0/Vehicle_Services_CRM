<?php

namespace App\Features\Statuses\Requests;

use App\Features\Statuses\Models\Status;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class DeleteStatusRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Where the records of the deleted status go: "changes" for single records, "replacement_status_id" for all the
     * rest. Both are optional, because an unused status needs neither.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        /** @var Status $status */
        $status = $this->route('status');

        // Loaded once, not once per change.
        $replacements = Rule::in(
            Status::query()
                ->where('type', $status->type)
                ->whereNull('system_key')
                ->whereKeyNot($status->status_id)
                ->pluck('status_id'),
        );

        return [
            'replacement_status_id' => ['nullable', 'integer', $replacements],
            'changes' => ['sometimes', 'array', 'max:500'],
            'changes.*.record_id' => ['required', 'integer', 'distinct'],
            'changes.*.status_id' => ['required', 'integer', $replacements],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        $message = 'Choose another status of the same type that is not a system status.';

        return [
            'replacement_status_id.in' => $message,
            'changes.*.status_id.in' => $message,
        ];
    }
}
