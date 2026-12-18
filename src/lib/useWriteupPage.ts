import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SECTIONS } from './writeupContent'

gsap.registerPlugin(ScrollTrigger)

/** Pinned on large, tall screens when motion is allowed (the `pinned:` variant); a plain list everywhere else. */
export const PINNED_QUERY =
  '(min-width: 1024px) and (min-height: 680px) and (prefers-reduced-motion: no-preference)'

const SCROLL_PER_FEATURE = 750

export function getScrollBehavior(): ScrollBehavior {
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
  return reduced ? 'auto' : 'smooth'
}

/** Recalculates pinned ScrollTrigger positions after fonts and screenshots settle. */
export function refreshWriteupLayout() {
  ScrollTrigger.refresh()
}

export function useActiveSection() {
  const [activeSection, setActiveSection] = useState<string>(SECTIONS[0].id)

  useEffect(() => {
    let frame = 0

    // The current section is the last one whose top has passed 30% of the viewport.
    // At the very bottom of the page the last section wins, even if it is short.
    function update() {
      frame = 0
      const line = window.innerHeight * 0.3
      const atBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2
      let current: string = SECTIONS[0].id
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
    el.scrollIntoView({ behavior: getScrollBehavior(), block: 'start' })
  }

  return { activeSection, scrollToSection }
}

export interface SchemaConnector {
  id: string
  d: string
}

/** Draws the foreign-key lines from each `[data-fk]` row to the `[data-pk]` row. */
export function useSchemaConnectors() {
  const containerRef = useRef<HTMLDivElement>(null)
  const [connectors, setConnectors] = useState<SchemaConnector[]>([])

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return

    function measure() {
      if (!container) return
      const wide =
        typeof window.matchMedia === 'function' && window.matchMedia('(min-width: 768px)').matches
      const target = container.querySelector('[data-pk]')
      if (!wide || !target) {
        setConnectors([])
        return
      }
      const box = container.getBoundingClientRect()
      const end = target.getBoundingClientRect()
      const x2 = end.left - box.left
      const y2 = end.top + end.height / 2 - box.top
      setConnectors(
        Array.from(container.querySelectorAll<HTMLElement>('[data-fk]'), (source, index) => {
          const start = source.getBoundingClientRect()
          const x1 = start.right - box.left
          const y1 = start.top + start.height / 2 - box.top
          const xm = Math.round((x1 + x2) / 2)
          return {
            id: source.dataset.fk || String(index),
            d: `M${x1} ${y1}H${xm}V${y2}H${x2}`,
          }
        }),
      )
    }

    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  return { containerRef, connectors }
}

/** Pins the showcase and scrubs between features with GSAP ScrollTrigger. */
export function useFeatureShowcase(featureCount: number) {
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
    window.scrollTo({ top, behavior: getScrollBehavior() })
  }

  return { containerRef, activeIndex, jumpToFeature }
}
