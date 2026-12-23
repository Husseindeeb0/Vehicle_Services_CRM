import type { MessagePurpose } from '../clients/messageTemplateApi'
import type { BadgeTone } from '../components/common/Badge'

export const MESSAGE_PURPOSES: Record<MessagePurpose, { label: string; tone: BadgeTone }> = {
  welcome: { label: 'Welcome', tone: 'green' },
  follow_up: { label: 'Follow-Up', tone: 'blue' },
  reminder: { label: 'Reminder', tone: 'amber' },
}
