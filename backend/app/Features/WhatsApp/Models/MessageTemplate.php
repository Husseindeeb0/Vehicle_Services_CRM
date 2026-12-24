<?php

namespace App\Features\WhatsApp\Models;

use App\Features\WhatsApp\Enums\MessagePurpose;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * WhatsApp text for a welcome, follow-up or reminder message.
 */
class MessageTemplate extends Model
{
    protected $table = 'message_templates';

    protected $primaryKey = 'message_template_id';

    protected $fillable = [
        'purpose',
        'system_key',
        'name',
        'body',
        'is_active',
    ];

    protected function casts(): array
    {
        return [
            'purpose' => MessagePurpose::class,
            'is_active' => 'boolean',
        ];
    }

    public function messages(): HasMany
    {
        return $this->hasMany(WhatsAppMessage::class, 'message_template_id', 'message_template_id');
    }
}
