/** Opens WhatsApp with the message already written. The admin still presses send. */
export function buildWhatsAppUrl(phone: string, text: string): string {
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}
