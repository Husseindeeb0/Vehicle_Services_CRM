/** The titles row of a table. */
export default function TableHead({ columns }: { columns: string[] }) {
  return (
    <thead>
      <tr>
        {columns.map((column) => (
          <th key={column} className="border-b border-line bg-slate-50 px-4 py-3 text-xs font-bold tracking-wide whitespace-nowrap text-muted uppercase">
            {column}
          </th>
        ))}
      </tr>
    </thead>
  )
}
