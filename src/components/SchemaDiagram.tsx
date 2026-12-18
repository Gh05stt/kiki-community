import { Diamond, Fingerprint, KeyRound } from 'lucide-react'
import { useSchemaConnectors } from '../lib/useWriteupPage'
import {
  REVIEWS_TABLE,
  USERS_TABLE,
  VOUCHES_TABLE,
  type SchemaTable,
} from '../lib/writeupContent'

function SchemaTableCard({ table, isTarget = false }: { table: SchemaTable; isTarget?: boolean }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-black/10 bg-white">
      <p className="border-b border-black/8 bg-[#faf8f8] px-4 py-2.5 font-mono text-sm font-bold text-ink">
        {table.name}
      </p>
      <ul>
        {table.columns.map((column) => (
          <li
            key={column.name}
            data-fk={column.references ? `${table.name}.${column.name}` : undefined}
            data-pk={isTarget && column.primary ? '' : undefined}
            className="flex items-center gap-2.5 border-b border-black/6 px-4 py-2 font-mono text-[13px] last:border-b-0"
          >
            <span className="flex w-9 shrink-0 items-center gap-1 text-ink/45">
              {column.primary && <KeyRound size={12} role="img" aria-label="Primary key" />}
              {column.unique && <Fingerprint size={12} role="img" aria-label="Unique" />}
              <Diamond
                size={10}
                fill={column.required ? 'currentColor' : 'none'}
                role="img"
                aria-label={column.required ? 'Required' : 'Optional'}
                className="ml-auto"
              />
            </span>
            <span className="min-w-0 truncate text-ink">{column.name}</span>
            {column.references && (
              <span className="shrink-0 text-wine md:hidden">→ {column.references}</span>
            )}
            <span className="ml-auto shrink-0 text-muted">{column.type}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SchemaDiagram() {
  const { containerRef, connectors } = useSchemaConnectors()

  return (
    <figure className="mx-auto mt-8 max-w-[880px] px-6">
      <div
        ref={containerRef}
        className="relative grid items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-x-20"
      >
        <div className="space-y-6">
          <SchemaTableCard table={VOUCHES_TABLE} />
          <SchemaTableCard table={REVIEWS_TABLE} />
        </div>
        <div className="md:mt-24">
          <SchemaTableCard table={USERS_TABLE} isTarget />
        </div>
        <svg
          aria-hidden
          className="pointer-events-none absolute inset-0 size-full overflow-visible text-ink/30"
        >
          {connectors.map(({ id, d }) => (
            <path key={id} d={d} fill="none" stroke="currentColor" strokeWidth={1.5} />
          ))}
        </svg>
      </div>
      <figcaption className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-muted">
        <span className="inline-flex items-center gap-1.5">
          <KeyRound size={12} aria-hidden /> Primary key
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Fingerprint size={12} aria-hidden /> Unique
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Diamond size={10} fill="currentColor" aria-hidden /> Required
        </span>
        <span className="inline-flex items-center gap-1.5">
          <Diamond size={10} aria-hidden /> Optional
        </span>
      </figcaption>
    </figure>
  )
}
