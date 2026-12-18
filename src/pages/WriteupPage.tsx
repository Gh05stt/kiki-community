import { ArrowUpRight, Diamond, Fingerprint, KeyRound } from 'lucide-react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'

/* ------------------------------------------------------------------ */
/* Content                                                             */
/* ------------------------------------------------------------------ */

const SECTIONS = [
  { id: 'intro', label: 'Intro' },
  { id: 'features', label: 'Features' },
  { id: 'architecture', label: 'Architecture' },
  { id: 'pagination', label: 'Pagination' },
  { id: 'limitations', label: 'Limitations' },
  { id: 'next', label: 'What’s next' },
]

interface Feature {
  id: string
  title: string
  summary: string
  details: string[]
  screenshot: string
  screenshotAlt: string
}

const FEATURES: Feature[] = [
  {
    id: 'community',
    title: 'The Community Page',
    summary: 'The best thing about an invite only club is that everyone knows each other.',
    details: [
      'Existing invite functionality',
      'View your existing network of people who you vouched for',
    ],
    screenshot: '/writeup/feature-club-card.png',
    screenshotAlt:
      'Kiki Community overview showing the burgundy Kiki Club invite card and network header',
  },
  {
    id: 'network',
    title: 'Direct & extended network',
    summary: 'Wait, who vouched for who?',
    details: [
      'See who vouched for you, and everyone you’ve vouched for',
      'See who your friends have vouched for too',
    ],
    screenshot: '/writeup/feature-network.png',
    screenshotAlt: 'Extended network grid showing people your friends have vouched for',
  },
  {
    id: 'profile',
    title: 'The New Profile Page',
    summary: 'The member profile was reworked to show how you’re connected to someone.',
    details: ['Refactored the existing layout', 'Visual graph showing your degrees of separation'],
    screenshot: '/writeup/feature-vouch-chain.png',
    screenshotAlt:
      'Isabella White profile page showing 2nd degree badge, How you know Isabella vouch chain, and room listing card',
  },
  {
    id: 'reviews',
    title: 'Community reviews & hosting',
    summary: 'See reviews from people you know, and the room someone is hosting all in one place.',
    details: ['References reviews against your connections', 'Easily view the room their hosting'],
    screenshot: '/writeup/feature-reviews-room.png',
    screenshotAlt:
      'Isabella White personal info pills, community reviews with a You know badge for James, and sticky Brixton room card',
  },
]

interface SchemaColumn {
  name: string
  type: string
  required: boolean
  primary?: boolean
  unique?: boolean
  references?: string
}

interface SchemaTable {
  name: string
  columns: SchemaColumn[]
}

const VOUCHES_TABLE: SchemaTable = {
  name: 'vouches',
  columns: [
    { name: 'id', type: 'uuid', required: true, primary: true },
    {
      name: 'voucher_id',
      type: 'uuid',
      required: true,
      references: 'users.id',
    },
    {
      name: 'vouchee_id',
      type: 'uuid',
      required: true,
      unique: true,
      references: 'users.id',
    },
    { name: 'status', type: 'text', required: true },
    { name: 'visibility', type: 'text', required: true },
    { name: 'created_at', type: 'timestamptz', required: true },
    { name: 'accepted_at', type: 'timestamptz', required: true },
    { name: 'revoked_at', type: 'timestamptz', required: false },
  ],
}

const REVIEWS_TABLE: SchemaTable = {
  name: 'reviews',
  columns: [
    { name: 'id', type: 'uuid', required: true, primary: true },
    {
      name: 'subject_id',
      type: 'uuid',
      required: true,
      references: 'users.id',
    },
    { name: 'author_id', type: 'uuid', required: true, references: 'users.id' },
    { name: 'context', type: 'text', required: true },
    { name: 'body', type: 'text', required: true },
    { name: 'created_at', type: 'timestamptz', required: true },
  ],
}

const USERS_TABLE: SchemaTable = {
  name: 'users',
  columns: [
    { name: 'id', type: 'uuid', required: true, primary: true },
    { name: 'first_name', type: 'text', required: true },
    { name: 'last_name', type: 'text', required: true },
    { name: 'avatar_url', type: 'text', required: false },
    { name: 'bio', type: 'text', required: false },
    { name: 'city', type: 'text', required: false },
    { name: 'country_code', type: 'varchar', required: false },
    { name: 'created_at', type: 'timestamptz', required: true },
    { name: 'age', type: 'int4', required: false },
    { name: 'gender', type: 'text', required: false },
    { name: 'nationality', type: 'text', required: false },
    { name: 'hometown', type: 'text', required: false },
    { name: 'occupation', type: 'text', required: false },
    { name: 'languages', type: 'text', required: false },
    { name: 'neighborhood', type: 'text', required: false },
    { name: 'room_price_per_night', type: 'int4', required: false },
    { name: 'room_image_url', type: 'text', required: false },
  ],
}

/* ------------------------------------------------------------------ */
/* Controllers                                                         */
/* ------------------------------------------------------------------ */

function useActiveSection() {
  const [activeSection, setActiveSection] = useState(SECTIONS[0].id)

  useEffect(() => {
    let frame = 0

    // The current section is the last one whose top has passed 30% of the viewport.
    // At the very bottom of the page the last section wins, even if it is short.
    function update() {
      frame = 0
      const line = window.innerHeight * 0.3
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let current = SECTIONS[0].id
      for (const section of SECTIONS) {
        const el = document.getElementById(section.id)
        if (el && (atBottom || el.getBoundingClientRect().top <= line)) current = section.id
      }
      setActiveSection(current)
    }

    function onScroll() {
      if (!frame) frame = window.requestAnimationFrame(update)
    }

    update()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  function scrollToSection(id: string) {
    const el = document.getElementById(id)
    if (!el) return
    setActiveSection(id)
    window.history.replaceState(window.history.state, '', `#${id}`)
    el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return { activeSection, scrollToSection }
}

/** Draws the foreign-key lines from each `[data-fk]` row to the `[data-pk]` row. */
function useSchemaConnectors() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [paths, setPaths] = useState<string[]>([])

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    function measure() {
      if (!container) return
      const wide =
        typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 768px)').matches
      const target = container.querySelector('[data-pk]')
      if (!wide || !target) {
        setPaths([])
        return
      }
      const box = container.getBoundingClientRect()
      const end = target.getBoundingClientRect()
      const x2 = end.left - box.left
      const y2 = end.top + end.height / 2 - box.top
      setPaths(
        Array.from(container.querySelectorAll('[data-fk]'), (source) => {
          const start = source.getBoundingClientRect()
          const x1 = start.right - box.left
          const y1 = start.top + start.height / 2 - box.top
          const xm = Math.round((x1 + x2) / 2)
          return `M${x1} ${y1}H${xm}V${y2}H${x2}`
        }),
      )
    }

    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return { containerRef, paths }
}

/* ------------------------------------------------------------------ */
/* Building blocks                                                     */
/* ------------------------------------------------------------------ */

const articleColumnClass = 'mx-auto w-full max-w-[680px] px-6'
const sectionHeadingClass =
  'text-3xl leading-tight font-extrabold tracking-[-0.04em] text-ink sm:text-[36px]'
const subheadingClass = 'mt-14 text-xl font-extrabold tracking-tight text-ink'
const proseBodyClass = 'space-y-5 text-[16px] leading-[1.75] text-ink/85'
const proseClass = `mt-4 ${proseBodyClass}`

function InlineCode({ children }: { children: ReactNode }) {
  return (
    <code className="rounded bg-surface px-1.5 py-0.5 text-[0.875em] font-semibold text-ink">
      {children}
    </code>
  )
}

interface DataTableProps {
  label: string
  columns: string[]
  rows: { key: string; cells: ReactNode[]; emphasis?: boolean }[]
  /** Right-aligns every column with tabular figures. */
  numeric?: boolean
  /** On phones, show each row as a block with the column names as labels. */
  stacked?: boolean
  caption?: string
}

function DataTable({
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
                    key={index}
                    scope="row"
                    className={`py-4 pr-4 text-[15px] leading-7 text-ink sm:pr-6 ${alignClass} ${stack('max-sm:block max-sm:p-0')} ${row.emphasis ? 'font-bold' : 'font-medium'}`}
                  >
                    {cell}
                  </th>
                ) : (
                  <td
                    key={index}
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

/* ------------------------------------------------------------------ */
/* Navigation                                                          */
/* ------------------------------------------------------------------ */

function WriteupNav({
  activeSection,
  onSelectSection,
}: {
  activeSection: string
  onSelectSection: (id: string) => void
}) {
  const scrollerRef = useRef<HTMLDivElement>(null)

  // On narrow screens the links scroll sideways: keep the current one in view.
  useEffect(() => {
    const scroller = scrollerRef.current
    const link = scroller?.querySelector<HTMLElement>(`a[href="#${activeSection}"]`)
    if (!scroller || !link || scroller.scrollWidth <= scroller.clientWidth) return
    const left =
      link.offsetLeft - scroller.offsetLeft - (scroller.clientWidth - link.offsetWidth) / 2
    scroller.scrollTo({ left, behavior: 'smooth' })
  }, [activeSection])

  return (
    <nav
      aria-label="Article sections"
      className="fixed inset-x-0 top-4 z-30 mx-auto flex w-[calc(100%-24px)] max-w-[960px] items-center justify-between gap-2 rounded-full border border-black/6 bg-white/92 p-1.5 shadow-[0_3px_8px_#0d201c14,0_10px_38px_#0d201c18] backdrop-blur-md sm:top-6 sm:w-fit sm:p-2 xl:top-1/2 xl:right-auto xl:left-8 xl:mx-0 xl:w-auto xl:-translate-y-1/2 xl:flex-col xl:items-start xl:gap-8 xl:rounded-none xl:border-0 xl:bg-transparent xl:p-0 xl:shadow-none xl:backdrop-blur-none"
    >
      <div
        ref={scrollerRef}
        className="flex min-w-0 items-center gap-0.5 overflow-x-auto pr-7 [mask-image:linear-gradient(to_right,black_calc(100%-28px),transparent)] [scrollbar-width:none] sm:gap-1 sm:pr-0 sm:[mask-image:none] xl:flex-col xl:items-stretch xl:gap-0 xl:overflow-visible xl:border-l xl:border-black/10"
      >
        {SECTIONS.map((section) => {
          const active = activeSection === section.id
          return (
            <a
              key={section.id}
              href={`#${section.id}`}
              aria-current={active ? 'location' : undefined}
              onClick={(event) => {
                event.preventDefault()
                onSelectSection(section.id)
              }}
              className={`shrink-0 rounded-full px-3 py-2 text-xs font-semibold transition-colors sm:px-3.5 sm:text-[13px] xl:-ml-px xl:rounded-none xl:border-l-2 xl:py-1.5 xl:pr-0 xl:pl-4 xl:hover:bg-transparent ${
                active
                  ? 'bg-[#e9e9e9] text-wine xl:border-wine xl:bg-transparent'
                  : 'text-ink/80 hover:bg-black/5 hover:text-ink xl:border-transparent xl:text-ink/60'
              }`}
            >
              {section.label}
            </a>
          )
        })}
      </div>
    </nav>
  )
}

/* ------------------------------------------------------------------ */
/* Feature showcase                                                    */
/* ------------------------------------------------------------------ */

gsap.registerPlugin(ScrollTrigger)

const screenshotFrameClass =
  'overflow-hidden rounded-[20px] border border-black/8 bg-white shadow-[0_18px_50px_rgba(13,33,29,0.10)]'

/** Pinned on large, tall screens when motion is allowed (the `pinned:` variant); a plain list everywhere else. */
const PINNED_QUERY =
  '(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)'
const SCROLL_PER_FEATURE = 750

function Screenshot({ feature, eager = false }: { feature: Feature; eager?: boolean }) {
  return (
    <img
      src={feature.screenshot}
      alt={feature.screenshotAlt}
      width={2560}
      height={1640}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className="block h-auto w-full"
    />
  )
}

function FeatureDetails({ feature, index }: { feature: Feature; index?: number }) {
  return (
    <>
      {index !== undefined && (
        <p className="mb-2 text-sm font-semibold text-wine tabular-nums">
          {index + 1} of {FEATURES.length}
        </p>
      )}
      <h3 className="text-2xl leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
        {feature.title}
      </h3>
      <p className="mt-3 text-[16px] leading-7 text-ink/80">{feature.summary}</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-6 text-ink/70 marker:text-wine/60">
        {feature.details.map((detail) => (
          <li key={detail}>{detail}</li>
        ))}
      </ul>
    </>
  )
}

/** Pins the showcase and scrubs between features with GSAP ScrollTrigger. */
function useFeatureShowcase(featureCount: number) {
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<ScrollTrigger | null>(null)
  const [activeIndex, setActiveIndex] = useState(0)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container || featureCount < 2 || typeof window.matchMedia !== 'function') return

    const mm = gsap.matchMedia()
    mm.add(PINNED_QUERY, () => {
      const text = gsap.utils.toArray<HTMLElement>('[data-showcase-text]', container)
      const media = gsap.utils.toArray<HTMLElement>('[data-showcase-media]', container)

      gsap.set([...text.slice(1), ...media.slice(1)], { autoAlpha: 0 })

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: container,
          start: 'top top',
          end: () => `+=${(featureCount - 1) * SCROLL_PER_FEATURE}`,
          pin: true,
          scrub: 0.4,
          anticipatePin: 1,
          snap: {
            snapTo: 1 / (featureCount - 1),
            duration: { min: 0.2, max: 0.5 },
            delay: 0.1,
            ease: 'power1.inOut',
            // Settle on the nearest feature, never skip one because of scroll direction or speed.
            inertia: false,
            directional: false,
          },
          onUpdate: (self) => {
            setActiveIndex(Math.round(self.progress * (featureCount - 1)))
          },
        },
      })

      // Feature i is fully shown at time i, so progress maps straight onto the index.
      // The next screenshot fades in over the current one, so the frame is never empty.
      for (let i = 0; i < featureCount - 1; i++) {
        tl.to(text[i], { autoAlpha: 0, y: -16, duration: 0.25, ease: 'power2.in' }, i + 0.25)
          .fromTo(
            text[i + 1],
            { autoAlpha: 0, y: 16 },
            { autoAlpha: 1, y: 0, duration: 0.25, ease: 'power2.out' },
            i + 0.5,
          )
          .fromTo(
            media[i + 1],
            { autoAlpha: 0, y: 12, scale: 0.98 },
            { autoAlpha: 1, y: 0, scale: 1, duration: 0.5, ease: 'power2.out' },
            i + 0.25,
          )
          .set(media[i], { autoAlpha: 0 }, i + 0.75)
      }
      tl.set({}, {}, featureCount - 1)

      triggerRef.current = tl.scrollTrigger ?? null
      // Add the pin's scroll room now, so restoring the scroll position on back/forward lands correctly.
      ScrollTrigger.refresh()
      return () => {
        triggerRef.current = null
        setActiveIndex(0)
      }
    })

    return () => mm.revert()
  }, [featureCount])

  function jumpToFeature(index: number) {
    const trigger = triggerRef.current
    if (!trigger) return
    const top = trigger.start + (trigger.end - trigger.start) * (index / (featureCount - 1))
    window.scrollTo({ top, behavior: 'smooth' })
  }

  return { containerRef, activeIndex, jumpToFeature }
}

const pinnedOnly = 'hidden pinned:block'
const unpinnedOnly = 'pinned:hidden'

function FeatureShowcase() {
  const { containerRef, activeIndex, jumpToFeature } = useFeatureShowcase(FEATURES.length)

  return (
    <section id="features" className="scroll-mt-28 bg-[#faf8f8]">
      <div
        ref={containerRef}
        className="py-24 sm:py-28 pinned:flex pinned:min-h-dvh pinned:items-center pinned:py-16"
      >
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-x-16 px-6 sm:px-10 xl:pl-[max(2.5rem,calc(200px-(100vw-1200px)/2))] pinned:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className={`max-w-[18ch] ${sectionHeadingClass}`}>So, this is what I built.</h2>

            {/* Pinned: one feature at a time, swapped by scroll. */}
            <div className={`mt-10 gap-5 ${pinnedOnly} pinned:flex`}>
              <div className="flex flex-col gap-1.5">
                {FEATURES.map((feature, index) => (
                  <button
                    key={feature.id}
                    type="button"
                    aria-label={`Show ${feature.title}`}
                    aria-current={index === activeIndex ? 'step' : undefined}
                    onClick={() => jumpToFeature(index)}
                    className="group flex w-4 flex-1 justify-center"
                  >
                    <span
                      className={`w-1 rounded-full transition-colors duration-300 ${
                        index <= activeIndex ? 'bg-wine' : 'bg-black/12 group-hover:bg-black/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="grid min-w-0 flex-1">
                {FEATURES.map((feature, index) => (
                  <div
                    key={feature.id}
                    data-showcase-text
                    aria-hidden={index !== activeIndex}
                    className="col-start-1 row-start-1"
                  >
                    <FeatureDetails feature={feature} index={index} />
                  </div>
                ))}
              </div>
            </div>

            {/* Unpinned: every feature with its screenshot. */}
            <ol className={`mt-12 space-y-16 ${unpinnedOnly}`}>
              {FEATURES.map((feature, index) => (
                <li key={feature.id}>
                  <FeatureDetails feature={feature} index={index} />
                  <div className={`mt-8 ${screenshotFrameClass}`}>
                    <Screenshot feature={feature} />
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className={`${pinnedOnly} ${screenshotFrameClass}`}>
            <div className="grid">
              {FEATURES.map((feature, index) => (
                <div
                  key={feature.id}
                  data-showcase-media
                  aria-hidden={index !== activeIndex}
                  className="col-start-1 row-start-1"
                >
                  <Screenshot feature={feature} eager={index === 0} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ------------------------------------------------------------------ */
/* Database diagram                                                    */
/* ------------------------------------------------------------------ */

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
            data-fk={column.references ? '' : undefined}
            data-pk={isTarget && column.primary ? '' : undefined}
            className="flex items-center gap-2.5 border-b border-black/6 px-4 py-2 font-mono text-[13px] last:border-b-0"
          >
            <span className="flex w-9 shrink-0 items-center gap-1 text-ink/45">
              {column.primary && <KeyRound size={12} aria-label="Primary key" />}
              {column.unique && <Fingerprint size={12} aria-label="Unique" />}
              <Diamond
                size={10}
                fill={column.required ? 'currentColor' : 'none'}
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

function SchemaDiagram() {
  const { containerRef, paths } = useSchemaConnectors()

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
          {paths.map((d) => (
            <path key={d} d={d} fill="none" stroke="currentColor" strokeWidth={1.5} />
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

/* ------------------------------------------------------------------ */
/* Page                                                                */
/* ------------------------------------------------------------------ */

export function WriteupPage() {
  const { activeSection, scrollToSection } = useActiveSection()

  return (
    <div className="min-h-dvh bg-white text-ink">
      <WriteupNav activeSection={activeSection} onSelectSection={scrollToSection} />

      <main className="pt-28 pb-32 sm:pt-36">
        {/* Intro */}
        <article
          id="intro"
          className={`${articleColumnClass} min-h-[50vh] scroll-mt-28 pb-20 sm:pb-24`}
        >
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.045em] text-ink sm:text-[48px]">
            Hey guys!
          </h1>
          <div className={`mt-7 ${proseBodyClass}`}>
            <p>
              In my interview, Rodger asked me how I’d conceptually build a feature which showed
              people how they’re connected to each other.
            </p>
            <p>
              I gave an answer at the time, but the more I thought about it, the more I figured I
              might as well build it out for you guys.
            </p>
          </div>
          <div className="mt-8">
            <Link
              to="/demo"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-wine-dark px-5 text-sm font-bold text-white transition-colors hover:bg-wine"
            >
              <span>See the demo</span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </article>

        <FeatureShowcase />

        {/* Architecture */}
        <section id="architecture" className="scroll-mt-28 pt-24">
          <div className={articleColumnClass}>
            <h2 className={sectionHeadingClass}>How I built it</h2>
            <div className={proseClass}>
              <p>
                I built the app in React and TypeScript with Tailwind. Supabase hosts a Postgres
                database, and TanStack Query handles the fetching and caching in the browser.
              </p>
            </div>

            <h3 className={subheadingClass}>The Architecture</h3>
          </div>

          <SchemaDiagram />

          <div className={articleColumnClass}>
            <div className={`mt-10 ${proseBodyClass}`}>
              <p>
                I used 3 tables, which I’m sure is significantly less complex than Kiki’s actual
                architecture, but it was everything this feature needed.
              </p>
            </div>
            <DataTable
              label="What each table does"
              columns={['Table', 'Purpose']}
              rows={[
                {
                  key: 'users',
                  cells: [
                    <InlineCode key="t">users</InlineCode>,
                    'The member’s profile. Room details are included here too for simplicity.',
                  ],
                },
                {
                  key: 'vouches',
                  cells: [
                    <InlineCode key="t">vouches</InlineCode>,
                    'Keeps track of who invited who, along with the relationship’s visibility, status and timestamps.',
                  ],
                },
                {
                  key: 'reviews',
                  cells: [
                    <InlineCode key="t">reviews</InlineCode>,
                    'Connects the person writing a review to the person they’re reviewing, with context about how they know each other.',
                  ],
                },
              ]}
            />
            <div className={proseClass}>
              <p>The database can then tell me James invited Isabella.</p>
            </div>

            <h3 className={subheadingClass}>Whose profile am I looking at?</h3>
            <div className={proseClass}>
              <p>
                The profile page loads on open, and we keep track of two people, Isabella, the
                person you’re viewing, and you, the person the connection starts from.
              </p>
            </div>

            <h3 className={subheadingClass}>What's preloaded?</h3>
            <div className={proseClass}>
              <p>
                If you come from the Community page, we cache some of the network in the browser.
                TanStack Query reuses it, and shares an in-flight request when two components need
                the same thing.
              </p>
              <p>
                If a query hasn’t been used for more than 5 minutes, it can drop out of the cache.
              </p>
            </div>

            <h3 className={subheadingClass}>Validating the data?</h3>
            <div className={proseClass}>
              <p>
                The member ID format is validated before being sent to the database. Then, when the
                data comes back, the path is sorted and checked for edge cases, like someone
                vouching for themselves or having two inviters.
              </p>
              <p>Network errors are retried once.</p>
              <p>
                If the response says James invited himself, making another request probably won’t
                help, so a <InlineCode>NetworkIntegrityError</InlineCode> is raised and we don’t
                retry.
              </p>
            </div>

            <h3 className={subheadingClass}>How are you two connected?</h3>
            <div className={proseClass}>
              <p>
                Supabase has a handful of functions, which are called depending on what’s needed.
              </p>
            </div>
            <DataTable
              label="Supabase functions"
              columns={['Function', 'Purpose']}
              rows={[
                ['get_member_profile', 'Isabella’s profile information'],
                ['get_voucher_members', 'Who invited Isabella'],
                ['get_vouched_members', 'People a member has invited'],
                ['get_member_reviews', 'Reviews written about Isabella'],
                ['get_vouch_path', 'How you’re connected to Isabella'],
              ].map(([name, purpose]) => ({
                key: name,
                cells: [<InlineCode key="f">{name}</InlineCode>, purpose],
              }))}
            />
            <div className={proseClass}>
              <p>
                <InlineCode>get_vouch_path</InlineCode> takes the viewer and the member you’re
                looking at, and returns the steps between them.
              </p>
              <p>The browser only draws the path, while the database finds it.</p>
            </div>
          </div>
        </section>

        {/* Pagination */}
        <section id="pagination" className={`${articleColumnClass} scroll-mt-28 pt-24`}>
          <h2 className={sectionHeadingClass}>What if James has vouched for 1,000 people?</h2>
          <div className={proseClass}>
            <p>I do have a few questions about how James got that many invites, but...</p>
          </div>

          <h3 className={subheadingClass}>Load James’s list 20 people at a time.</h3>
          <div className={proseClass}>
            <p>
              The database returns up to 21 rows. The first 20 are users, and the extra row tells us
              if there's another page.
            </p>
            <p>
              Which saves us counting all 1,000 rows just to decide whether to show “Load more”.
            </p>
          </div>

          <h3 className={subheadingClass}>Keeping track of the last person seen.</h3>
          <div className={proseClass}>
            <p>The cursor uses the time the vouch was accepted and the vouch ID.</p>
          </div>
          <pre className="mt-5 overflow-x-auto rounded-2xl bg-surface px-5 py-4 text-[14px] leading-6 font-semibold text-ink">
            <code>ORDER BY accepted_at DESC, id DESC</code>
          </pre>
          <div className={proseClass}>
            <p>
              If two invites were accepted at exactly the same time, the ID breaks the tie. The
              outgoing index follows that same order for each inviter.
            </p>
            <p>
              Page two starts after person 20. Starting after person 21 would skip them entirely.
            </p>
          </div>
        </section>

        {/* Limitations */}
        <section id="limitations" className={`${articleColumnClass} scroll-mt-28 pt-24`}>
          <h2 className={sectionHeadingClass}>Limitations</h2>

          <h3 className={subheadingClass}>Would people want to show up here?</h3>
          <div className={proseClass}>
            <p>
              If I vouch for someone, I’m happy for them to know I did it. But, would I expect
              everyone else I’ve invited to be able to see that too?
            </p>
            <p>
              To solve this, we can add a toggle in a privacy settings menu, where members can
              control the visibility of their profile.
            </p>
          </div>

          <h3 className={subheadingClass}>A review can only tell you so much</h3>
          <div className={proseClass}>
            <p>
              Not everyone leaves one, and the ones that do get written tend to lean positive.
              People who had an awkward stay might not say anything.
            </p>
            <p>
              The room details are in the member profile, and reviews are attached to people. If
              Isabella moved, Amber’s review of the old flat could end up next to a photo of the new
              one.
            </p>
            <p>We could split reviews into two kinds: one for the person, and one for a booking.</p>
            <p>
              If it’s in scope, a low-cost LLM could further validate whether a review is about the
              person or the stay, and give the author a nudge if it doesn’t look like it matches a
              booking.
            </p>
          </div>
        </section>

        {/* Product thinking */}
        <section id="next" className={`${articleColumnClass} scroll-mt-28 pt-24`}>
          <h2 className={sectionHeadingClass}>One more thing</h2>
          <div className={proseClass}>
            <p>
              I built this from the guest’s POV, but I think it might be even more useful from the
              host’s side.
            </p>
            <p>
              Say I’m heading back to Auckland for Christmas and someone’s asked to stay in my room
              in London.
            </p>
            <p>
              Before I let them stay, I’d love to know if there’s someone I can message and ask,
              “Hey, how do you know them?”
            </p>
            <p>Perhaps we could try showing the connection on the booking request itself?</p>
          </div>
        </section>

        {/* Closing */}
        <div className={`${articleColumnClass} pt-24`}>
          <div className="rounded-[28px] bg-wine-dark p-8 text-white sm:p-10">
            <h2 className="text-2xl leading-tight font-extrabold tracking-[-0.03em] sm:text-[28px]">
              Anyways, have a look.
            </h2>
            <div className="mt-4 space-y-4 text-[16px] leading-[1.7] text-white/85">
              <p>
                Open a profile, see how you’re connected, then see what reviews have been written
              </p>
              <p>
                I’m also curious, how close was this to what you had in mind when we first spoke?
              </p>
            </div>
            <Link
              to="/demo"
              className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-wine-dark transition-colors hover:bg-wine-soft"
            >
              <span>Open the demo</span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
          <p className="mt-10 text-[16px] leading-[1.75] text-ink/85">
            Best regards,
            <br />
            <span className="font-semibold text-ink">Baljot Toor</span>
          </p>
        </div>
      </main>
    </div>
  )
}
