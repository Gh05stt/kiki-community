import { useEffect, useRef } from 'react'
import { getScrollBehavior } from '../lib/useWriteupPage'
import { SECTIONS } from '../lib/writeupContent'

export function WriteupNav({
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
    scroller.scrollTo({ left, behavior: getScrollBehavior() })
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
