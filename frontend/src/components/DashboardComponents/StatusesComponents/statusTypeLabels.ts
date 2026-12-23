import type { StatusType } from '../../../types/statusTypes'

export const STATUS_TYPES: StatusType[] = ['client', 'lead', 'deal']

export const statusTypeLabels: Record<StatusType, string> = {
  client: 'Clients',
  lead: 'Leads',
  deal: 'Deals',
}

/** The type comes from the page's address, where anything can be written. */
export function isStatusType(value: string | null): value is StatusType {
  return STATUS_TYPES.some((type) => type === value)
}

/** Such as "1 client" or "3 clients". */
export function countRecords(type: StatusType, count: number): string {
  return `${count} ${type}${count === 1 ? '' : 's'}`
}
