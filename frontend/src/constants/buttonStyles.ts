/** The looks of a button. */
export const BUTTON_VARIANTS = {
  primary: 'bg-primary text-white hover:bg-primary-hover',
  secondary: 'border border-line bg-surface text-ink hover:bg-page',
  danger: 'bg-danger text-white hover:bg-red-600',
  success: 'bg-success text-white hover:bg-green-700',
  // The colored actions inside lists, lighter so they do not take the attention from the page's main button.
  dangerSoft: 'border border-red-200 bg-red-50 text-red-600 hover:bg-red-100',
  successSoft: 'border border-green-200 bg-green-50 text-green-700 hover:bg-green-100',
}

export const BUTTON_SIZES = {
  normal: 'gap-2 px-4 py-2 text-sm',
  /** The actions of one row or card. */
  small: 'gap-1 px-2.5 py-1.5 text-xs',
}
