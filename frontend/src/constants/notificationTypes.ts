import type { NotificationType } from '../clients/adminNotificationApi'
import type { BadgeTone } from '../components/common/Badge'

export const NOTIFICATION_TYPES: Record<NotificationType, { label: string; tone: BadgeTone }> = {
  follow_up: { label: 'Follow-Up', tone: 'blue' },
  reminder: { label: 'Reminder', tone: 'amber' },
  deal_expiry: { label: 'Deal Expiry', tone: 'red' },
}
