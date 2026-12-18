import type { ReactNode } from 'react'

export function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-surface px-1.5 py-0.5 text-[0.875em] font-semibold text-ink">
      {children}
    </code>
  )
}

export interface DataTableProps {
  label: string
  columns: string[]
  rows: { key: string; cells: ReactNode[]; emphasis?: boolean }[]
  /** Right-aligns every column with tabular figures. */
  numeric?: boolean
  /** On phones, show each row as a block with the column names as labels. */
  stacked?: boolean
  caption?: string
}

export function DataTable({
  label,
  columns,
  rows,
  numeric = false,
  stacked = false,
  caption,
}: DataTableProps) {
  const alignClass = numeric ? 'text-right tabular-nums' : ''
  const stack = (classes: string) => (stacked ? classes : '')

  return (
    <div role="region" aria-label={label} className="mt-8">
      <table
        className={`w-full border-collapse text-left ${numeric ? 'table-fixed' : ''} ${stack('max-sm:block')}`}
      >
        {caption && (
          <caption className="caption-bottom pt-3 text-left text-[13px] leading-5 text-muted">
            {caption}
          </caption>
        )}
        <thead className={stack('max-sm:sr-only')}>
          <tr className="border-b border-black/15 text-sm font-semibold text-ink">
            {columns.map((column) => (
              <th
                key={column}
                scope="col"
                className={`py-3 pr-4 align-bottom text-balance last:pr-0 sm:pr-6 sm:last:pr-0 ${alignClass}`}
              >
                {column}
              </th>
            ))}
          </tr>
        </thead>
        <tbody
          className={`divide-y divide-black/8 ${stack('max-sm:block max-sm:border-t max-sm:border-black/15')}`}
        >
          {rows.map((row) => (
            <tr key={row.key} className={`align-top ${stack('max-sm:block max-sm:py-5')}`}>
              {row.cells.map((cell, index) =>
                index === 0 ? (
                  <th
                    key={columns[index] ?? index}
                    scope="row"
                    className={`py-4 pr-4 text-[15px] leading-7 text-ink sm:pr-6 ${alignClass} ${stack('max-sm:block max-sm:p-0')} ${row.emphasis ? 'font-bold' : 'font-medium'}`}
                  >
                    {cell}
                  </th>
                ) : (
                  <td
                    key={columns[index] ?? index}
                    className={`py-4 pr-4 text-[15px] leading-7 text-ink/80 last:pr-0 sm:pr-6 sm:last:pr-0 ${alignClass} ${stack('max-sm:mt-3 max-sm:block max-sm:p-0')}`}
                  >
                    {stacked && (
                      <span className="block text-[13px] leading-5 font-semibold text-muted sm:hidden">
                        {columns[index]}
                      </span>
                    )}
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
