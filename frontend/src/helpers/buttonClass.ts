import { BUTTON_SIZES, BUTTON_VARIANTS } from '../constants/buttonStyles'

export interface ButtonStyle {
  variant?: keyof typeof BUTTON_VARIANTS
  size?: keyof typeof BUTTON_SIZES
}

/** For Button, and for a link that looks like one. */
export function buttonClass({ variant = 'primary', size = 'normal' }: ButtonStyle = {}): string {
  return `inline-flex cursor-pointer items-center justify-center rounded-lg font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_SIZES[size]} ${BUTTON_VARIANTS[variant]}`
}
