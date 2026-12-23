const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })

/** "1500.00" becomes "$1,500.00". */
export function formatAmount(amount: string | null): string {
  return amount === null ? '—' : dollars.format(Number(amount))
}

/** What the API receives: always two decimals, so "150" and the saved "150.00" are the same amount. Empty = null. */
export function toAmount(input: string): string | null {
  return input.trim() === '' ? null : Number(input).toFixed(2)
}
