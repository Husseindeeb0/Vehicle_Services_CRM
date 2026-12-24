<?php

namespace App\Features\WhatsApp\Requests\MessageTemplates;

use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexMessageTemplateRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= from PaginatedRequest, and the optional ?purpose=, ?system_key= and ?is_active=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'purpose' => ['sometimes', 'nullable', Rule::enum(MessagePurpose::class)],
            'system_key' => ['sometimes', 'nullable', Rule::enum(MessagePurpose::class)],
            // In an address a boolean is text: the frontend sends "true", which the boolean rule refuses.
            'is_active' => ['sometimes', 'nullable', Rule::in(['true', 'false', '1', '0'])],
        ];
    }

    public function purpose(): ?MessagePurpose
    {
        return $this->enum('purpose', MessagePurpose::class);
    }

    /**
     * Only the fixed template with this key, such as "welcome".
     */
    public function systemKey(): ?MessagePurpose
    {
        return $this->enum('system_key', MessagePurpose::class);
    }

    /**
     * Null = active and inactive templates.
     */
    public function isActive(): ?bool
    {
        return $this->filled('is_active') ? $this->boolean('is_active') : null;
    }
}
