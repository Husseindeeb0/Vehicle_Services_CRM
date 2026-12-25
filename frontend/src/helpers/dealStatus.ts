import type { Deal } from '../types/dealTypes'
import type { Status } from '../types/statusTypes'
import { daysUntil } from './dates'

/**
 * Why a status cannot be chosen for a deal, or undefined when it can. An expired deal has nothing left to cancel. The
 * backend refuses it too.
 */
export function getDealStatusBlock(deal: Deal, status: Status, expiresAt = deal.expires_at): string | undefined {
  // An empty date in the form is no date.
  const isExpired = expiresAt ? daysUntil(expiresAt) < 0 : false

  return status.system_key === 'cancelled' && deal.status.system_key !== 'cancelled' && isExpired ? 'deal expired' : undefined
}
