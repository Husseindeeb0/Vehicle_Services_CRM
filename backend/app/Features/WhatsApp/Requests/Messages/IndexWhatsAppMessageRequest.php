<?php

namespace App\Features\WhatsApp\Requests\Messages;

use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Shared\Pagination\PaginatedRequest;
use Illuminate\Validation\Rule;

class IndexWhatsAppMessageRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= from PaginatedRequest, and the optional ?client_id= and ?purpose=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'client_id' => ['sometimes', 'nullable', 'integer'],
            'purpose' => ['sometimes', 'nullable', Rule::enum(MessagePurpose::class)],
        ];
    }

    public function clientId(): ?int
    {
        return $this->filled('client_id') ? $this->integer('client_id') : null;
    }

    public function purpose(): ?MessagePurpose
    {
        return $this->enum('purpose', MessagePurpose::class);
    }
}
