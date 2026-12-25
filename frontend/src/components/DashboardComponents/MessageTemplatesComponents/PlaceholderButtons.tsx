/** The backend replaces these with the client's own details. */
const PLACEHOLDERS = [
  { text: '{client_name}', meaning: "The client's full name" },
  { text: '{plate_number}', meaning: 'The plate of the vehicle' },
  { text: '{service}', meaning: 'The name of the service, such as Insurance' },
  { text: '{expires_at}', meaning: 'The expiry date of the deal' },
]

export default function PlaceholderButtons({ onInsert }: { onInsert: (placeholder: string) => void }) {
  return (
    <div className="-mt-2 mb-4 text-sm text-muted">
      <p className="mb-2">Placeholders are replaced with the client's real details when you write the message. Click one to add it.</p>
      <ul className="space-y-1.5">
        {PLACEHOLDERS.map(({ text, meaning }) => (
          <li key={text} className="flex flex-wrap items-center gap-x-2">
            <button
              type="button"
              onClick={() => onInsert(text)}
              className="cursor-pointer rounded-md border border-line bg-page px-2 py-0.5 font-mono text-xs transition-colors hover:border-primary hover:text-blue-600"
            >
              {text}
            </button>
            {meaning}
          </li>
        ))}
      </ul>
    </div>
  )
}
