/** The backend replaces these with the client's own details. */
const PLACEHOLDERS = ['{client_name}', '{plate_number}', '{service}', '{expires_at}']

export default function PlaceholderButtons({ onInsert }: { onInsert: (placeholder: string) => void }) {
  return (
    <div className="-mt-2 mb-4 flex flex-wrap items-center gap-1.5">
      <span className="text-xs text-muted">Insert placeholder:</span>
      {PLACEHOLDERS.map((placeholder) => (
        <button
          key={placeholder}
          type="button"
          onClick={() => onInsert(placeholder)}
          className="cursor-pointer rounded-md border border-line bg-page px-2 py-0.5 font-mono text-xs transition-colors hover:border-primary hover:text-blue-600"
        >
          {placeholder}
        </button>
      ))}
    </div>
  )
}
