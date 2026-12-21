<?php

namespace App\Features\WhatsApp\Models;

use App\Features\Clients\Models\Client;
use App\Features\Leads\Models\Lead;
use App\Features\WhatsApp\Enums\MessagePurpose;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A WhatsApp message the admin confirmed as sent.
 */
class WhatsAppMessage extends Model
{
    protected $table = 'whatsapp_messages';

    protected $primaryKey = 'whatsapp_message_id';

    protected $fillable = [
        'client_id',
        'lead_id',
        'message_template_id',
        'purpose',
        'phone',
        'body',
    ];

    protected function casts(): array
    {
        return [
            'purpose' => MessagePurpose::class,
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class, 'client_id', 'client_id');
    }

    public function lead(): BelongsTo
    {
        return $this->belongsTo(Lead::class, 'lead_id', 'lead_id');
    }

    public function template(): BelongsTo
    {
        return $this->belongsTo(MessageTemplate::class, 'message_template_id', 'message_template_id');
    }
}
