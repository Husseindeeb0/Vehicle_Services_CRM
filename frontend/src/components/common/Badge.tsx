import type { ReactNode } from 'react'

const tones = {
  blue: 'bg-primary-soft text-blue-700',
  green: 'bg-green-100 text-green-700',
  amber: 'bg-amber-100 text-amber-700',
  red: 'bg-red-100 text-red-700',
  gray: 'bg-slate-200 text-slate-700',
}

export type BadgeTone = keyof typeof tones

export default function Badge({ tone = 'blue', children }: { tone?: BadgeTone; children: ReactNode }) {
  return <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${tones[tone]}`}>{children}</span>
}
