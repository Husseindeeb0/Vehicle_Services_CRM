<?php

namespace App\Features\Reports\Enums;

/**
 * Which date of a deal the from and to of the report are about.
 */
enum DealDateType: string
{
    // The day the lead was converted.
    case Deal = 'deal';
    // Deals without an expiry date are left out once a from or to is given.
    case Expiry = 'expiry';
    // Deals whose invoice was not sent are left out once a from or to is given.
    case Invoice = 'invoice';

    /**
     * The column in the deals table. Written here, so nothing the client sends reaches the query as a column name.
     */
    public function column(): string
    {
        return match ($this) {
            self::Deal => 'created_at',
            self::Expiry => 'expires_at',
            self::Invoice => 'invoice_sent_at',
        };
    }
}
