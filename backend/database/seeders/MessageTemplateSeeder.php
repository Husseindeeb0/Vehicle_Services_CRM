<?php

namespace Database\Seeders;

use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Features\WhatsApp\Models\MessageTemplate;
use Illuminate\Database\Seeder;

/**
 * The fixed templates every installation needs, because the rules know them by their key. Running it again changes nothing,
 * also after the admin renamed them or edited their text.
 */
class MessageTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $this->addFixedTemplate(
            MessagePurpose::Welcome,
            'Welcome',
            'Hello {client_name}, welcome to AutoCRM! We are happy to assist you with your vehicle services.'
        );
        $this->addFixedTemplate(
            MessagePurpose::FollowUp,
            'Follow-Up',
            'Hello {client_name}, just following up with you regarding {service} for your vehicle {plate_number}.'
        );
        $this->addFixedTemplate(
            MessagePurpose::Reminder,
            'Reminder',
            'Hello {client_name}, this is a reminder about {service} for your vehicle {plate_number}.'
        );
    }

    private function addFixedTemplate(MessagePurpose $key, string $name, string $body): void
    {
        if (MessageTemplate::where('system_key', $key)->exists()) {
            return;
        }

        // A database from before the keys already has such a template: it gets the key, so there are not two of them.
        $existing = MessageTemplate::where('purpose', $key)->oldest('message_template_id')->first();
        if ($existing !== null) {
            $existing->update(['system_key' => $key->value]);

            return;
        }

        MessageTemplate::create(['system_key' => $key->value, 'purpose' => $key, 'name' => $name, 'body' => $body, 'is_active' => true]);
    }
}
