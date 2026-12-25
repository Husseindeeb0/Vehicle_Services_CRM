<?php

namespace App\Features\Reports\Enums;

/**
 * What the services report counts.
 */
enum ServiceReportRecords: string
{
    // Not cancelled. An expired deal is still a success: the client paid, and the service ended on its day.
    case SuccessfulDeals = 'successful_deals';
    case CancelledDeals = 'cancelled_deals';
    // Expired, and the client never asked for the same service again.
    case NotRenewedDeals = 'not_renewed_deals';
    case AllLeads = 'all_leads';
    case LostLeads = 'lost_leads';

    public function isDeals(): bool
    {
        return $this !== self::AllLeads && $this !== self::LostLeads;
    }

    /**
     * The date that decides the month of a record. Written here, so nothing the client sends reaches the query as a
     * column name.
     */
    public function dateColumn(): string
    {
        return match ($this) {
            self::SuccessfulDeals, self::CancelledDeals => 'deals.created_at',
            // The client left when the service ended, not when it was sold a year before.
            self::NotRenewedDeals => 'deals.expires_at',
            self::AllLeads, self::LostLeads => 'leads.created_at',
        };
    }

    /**
     * The title of the numbers in the Excel file.
     */
    public function countTitle(): string
    {
        return match ($this) {
            self::SuccessfulDeals => 'Deals',
            self::CancelledDeals => 'Cancelled deals',
            self::NotRenewedDeals => 'Not renewed deals',
            self::AllLeads => 'Leads',
            self::LostLeads => 'Lost leads',
        };
    }

    /**
     * The title of the money in the Excel file. Only a successful deal is revenue.
     */
    public function amountTitle(): string
    {
        return match ($this) {
            self::SuccessfulDeals => 'Revenue',
            self::CancelledDeals => 'Cancelled amount',
            self::NotRenewedDeals => 'Not renewed amount',
            self::AllLeads => 'Expected amount',
            self::LostLeads => 'Lost amount',
        };
    }
}
