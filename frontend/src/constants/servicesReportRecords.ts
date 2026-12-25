import type { ServicesReportRecords } from '../types/reportTypes'

interface RecordsText {
  type: 'deals' | 'leads'
  /** The choice in the filter. */
  option: string
  countLabel: string
  amountLabel: string
  /** What exactly is counted, and in which month. */
  note: string
}

export const SERVICES_REPORT_RECORDS: Record<ServicesReportRecords, RecordsText> = {
  successful_deals: {
    type: 'deals',
    option: 'Successful',
    countLabel: 'Deals',
    amountLabel: 'Revenue',
    note: 'All deals that were not cancelled, also the expired ones. Each counts in the month it was made.',
  },
  cancelled_deals: {
    type: 'deals',
    option: 'Cancelled',
    countLabel: 'Cancelled deals',
    amountLabel: 'Cancelled amount',
    note: 'Deals that were cancelled. Each counts in the month it was made.',
  },
  not_renewed_deals: {
    type: 'deals',
    option: 'Not renewed',
    countLabel: 'Not renewed deals',
    amountLabel: 'Not renewed amount',
    note: 'Deals that expired, and the client never asked again for the same service and car. Each counts in the month it expired.',
  },
  all_leads: {
    type: 'leads',
    option: 'All',
    countLabel: 'Leads',
    amountLabel: 'Expected amount',
    note: 'Everyone who asked for a service, whatever happened after. Each counts in the month it was added.',
  },
  lost_leads: {
    type: 'leads',
    option: 'Lost',
    countLabel: 'Lost leads',
    amountLabel: 'Lost amount',
    note: 'Leads that did not become a deal. Each counts in the month it was added.',
  },
}
