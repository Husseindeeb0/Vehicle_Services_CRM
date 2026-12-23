const layouts = {
  /** The whole screen, before the dashboard is known. */
  screen: 'min-h-dvh flex-col gap-3 bg-page',
  /** A page inside the dashboard. */
  page: 'min-h-[60vh] flex-col gap-3',
  /** In the place of a list. */
  card: 'flex-col gap-3 rounded-xl border border-line bg-surface py-12 shadow-sm',
  /** One line inside a window, a menu or a box. */
  small: 'gap-2 px-3 py-4',
}

interface LoaderProps {
  layout?: keyof typeof layouts
  label?: string
}

/** The one loading sign of the site. */
export default function Loader({ layout = 'card', label = 'Loading...' }: LoaderProps) {
  return (
    <div role="status" className={`flex items-center justify-center text-sm text-muted ${layouts[layout]}`}>
      <span
        aria-hidden
        className={`animate-spin rounded-full border-primary-soft border-t-primary motion-reduce:[animation-duration:3s] ${layout === 'small' ? 'size-4 border-2' : 'size-9 border-4'}`}
      />
      {label}
    </div>
  )
}
