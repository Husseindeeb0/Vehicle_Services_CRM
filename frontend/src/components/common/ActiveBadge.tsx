export default function ActiveBadge({ isActive }: { isActive: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 text-sm font-medium ${isActive ? 'text-ink' : 'text-muted'}`}>
      <span aria-hidden className={`size-2.5 rounded-full ${isActive ? 'bg-success' : 'bg-slate-300'}`} />
      {isActive ? 'Active' : 'Inactive'}
    </span>
  )
}
