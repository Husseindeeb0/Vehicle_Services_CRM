<?php

namespace App\Features\Statuses\Enums;

/**
 * Statuses the code relies on. The admin may rename them, but not remove them.
 */
enum StatusKey: string
{
    // Client: no new leads, deals, messages or reminders.
    case Blocked = 'blocked';
    // Lead: converted into a deal.
    case Won = 'won';
    // Lead: needs a loss reason.
    case Lost = 'lost';
    // Deal: no expiry notifications.
    case Cancelled = 'cancelled';
}
