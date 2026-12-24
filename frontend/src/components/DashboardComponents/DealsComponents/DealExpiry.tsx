import { daysUntil } from '../../../helpers/dates'
import type { Deal } from '../../../types/dealTypes'
import Badge from '../../common/Badge'

/** As the first expiry reminder: 30 days before. */
const EXPIRES_SOON_DAYS = 30

/** The expiry date, with a warning when it is near or has passed. */
export default function DealExpiry({ deal }: { deal: Deal }) {
  if (deal.expires_at === null) {
    return <span className="text-muted">—</span>
  }

  const days = daysUntil(deal.expires_at)
  // A cancelled deal has nothing to renew.
  const hasWarning = deal.status.system_key !== 'cancelled' && days <= EXPIRES_SOON_DAYS

  return (
    <>
      {deal.expires_at}
      {hasWarning && (
        <p className="mt-1">
          <Badge tone={days < 0 ? 'red' : 'amber'}>{getWarning(days)}</Badge>
        </p>
      )}
    </>
  )
}

function getWarning(days: number): string {
  if (days < 0) {
    return 'Expired'
  }
  if (days === 0) {
    return 'Today'
  }

  return days === 1 ? 'Tomorrow' : `In ${days} days`
}
