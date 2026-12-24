<?php

namespace App\Features\WhatsApp\Requests\Messages;

use App\Shared\Pagination\PaginatedRequest;

class MessageLeadsRequest extends PaginatedRequest
{
    /**
     * ?page= and ?search= (service or plate number) from PaginatedRequest, and the required ?client_id=.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'client_id' => ['required', 'integer'],
        ];
    }

    public function clientId(): int
    {
        return $this->integer('client_id');
    }
}
