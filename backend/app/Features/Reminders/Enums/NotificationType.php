<?php

namespace App\Features\Reminders\Enums;

/**
 * Why the daily check notified the admin.
 */
enum NotificationType: string
{
    // A client's follow-up date has arrived.
    case FollowUp = 'follow_up';
    // A reminder the admin set has come due.
    case Reminder = 'reminder';
    // A deal's service is about to expire.
    case DealExpiry = 'deal_expiry';
}
