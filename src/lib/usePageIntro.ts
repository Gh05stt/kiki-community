import { useEffect, useRef, useState } from 'react'
import { preloadPage } from './preload'

export type PageIntroKey = 'writeup' | 'community'

const ALL_INTRO_KEYS: readonly PageIntroKey[] = ['writeup', 'community']
const seenPages = new Set<PageIntroKey>()

export function hasSeenIntro(page: PageIntroKey): boolean {
  return seenPages.has(page)
}

export function markIntroSeen(page: PageIntroKey): void {
  seenPages.add(page)
}

export function markAllIntrosSeen(): void {
  for (const page of ALL_INTRO_KEYS) seenPages.add(page)
}

export function resetIntroState(): void {
  seenPages.clear()
}

export interface UsePageIntroOptions {
  /** Whether async page data has finished loading. Defaults to true. */
  dataReady?: boolean
  /** Image URLs to preload and decode before revealing the page. */
  images?: readonly string[]
  /** Called once preloading finishes, right before the loader fades out. */
  onReady?: () => void
}

export function usePageIntro(
  page: PageIntroKey,
  { dataReady = true, images, onReady }: UsePageIntroOptions = {},
) {
  const [visible, setVisible] = useState(() => !hasSeenIntro(page))
  const [drawn, setDrawn] = useState(false)
  const [preloaded, setPreloaded] = useState(false)
  const [timedOut, setTimedOut] = useState(false)
  const onReadyRef = useRef(onReady)

  useEffect(() => {
    onReadyRef.current = onReady
  }, [onReady])

  const imagesKey = images ? images.filter(Boolean).join('\0') : ''

  useEffect(() => {
    if (!visible) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const duration = reduced ? 0 : 640
    const drawTimer = window.setTimeout(() => setDrawn(true), duration)
    // Safety cap so the overlay never blocks the page indefinitely if a request stalls.
    const safetyTimer = window.setTimeout(() => setTimedOut(true), 6000)
    return () => {
      window.clearTimeout(drawTimer)
      window.clearTimeout(safetyTimer)
    }
  }, [visible])

  useEffect(() => {
    if (!visible || !dataReady || preloaded) return
    let active = true
    const urls = imagesKey ? imagesKey.split('\0') : []
    void preloadPage({ images: urls }).then(() => {
      if (!active) return
      onReadyRef.current?.()
      setPreloaded(true)
    })
    return () => {
      active = false
    }
  }, [visible, dataReady, preloaded, imagesKey])

  const ready = timedOut || (drawn && preloaded)

  useEffect(() => {
    if (!visible || !ready) return
    const timer = window.setTimeout(() => {
      markIntroSeen(page)
      setVisible(false)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [page, visible, ready])

  function dismiss() {
    markIntroSeen(page)
    setVisible(false)
  }

  return { visible, ready, dismiss }
}
