<?php

namespace Database\Seeders;

use App\Features\WhatsApp\Enums\MessagePurpose;
use App\Features\WhatsApp\Models\MessageTemplate;
use Illuminate\Database\Seeder;

/**
 * The fixed system templates every installation starts with. Running it again changes nothing,
 * even if the admin renamed or edited their text.
 */
class MessageTemplateSeeder extends Seeder
{
    public function run(): void
    {
        MessageTemplate::firstOrCreate(
            ['system_key' => 'welcome'],
            [
                'purpose' => MessagePurpose::Welcome,
                'name' => 'Welcome',
                'body' => 'Hello {client_name}, welcome to AutoCRM! We are happy to assist you with your vehicle services.',
                'is_active' => true,
            ]
        );

        MessageTemplate::firstOrCreate(
            ['system_key' => 'follow_up'],
            [
                'purpose' => MessagePurpose::FollowUp,
                'name' => 'Follow-Up',
                'body' => 'Hello {client_name}, just following up with you regarding {service} for your vehicle {plate_number}.',
                'is_active' => true,
            ]
        );
    }
}
