<?php

namespace App\Features\WhatsApp\Enums;

enum MessagePurpose: string
{
    // Sent once per client.
    case Welcome = 'welcome';
    case FollowUp = 'follow_up';
    case Reminder = 'reminder';
}
