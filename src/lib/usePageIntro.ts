import { useEffect, useState } from 'react'

const introKey = 'kiki.community.loaded'

function needsIntro() {
  try {
    return !sessionStorage.getItem(introKey)
  } catch {
    return true
  }
}

function markIntroSeen() {
  try {
    sessionStorage.setItem(introKey, '1')
  } catch {
    // Storage may be unavailable in private browsing.
  }
}

function waitForImage(image: HTMLImageElement) {
  const decode = () =>
    typeof image.decode === 'function' ? image.decode().catch(() => {}) : Promise.resolve()
  if (image.complete) return decode()
  return new Promise<void>((resolve) => {
    const done = () => {
      void decode().finally(resolve)
    }
    image.addEventListener('load', done, { once: true })
    image.addEventListener('error', () => resolve(), { once: true })
  })
}

export function usePageIntro(dataReady: boolean) {
  const [visible, setVisible] = useState(() => needsIntro() || !dataReady)
  const [drawn, setDrawn] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!visible) return
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    const duration = reduced ? 0 : 640
    const drawTimer = window.setTimeout(() => setDrawn(true), duration)
    // Safety cap so the overlay never blocks the page indefinitely if a request stalls.
    const safetyTimer = window.setTimeout(() => setReady(true), 6000)
    return () => {
      window.clearTimeout(drawTimer)
      window.clearTimeout(safetyTimer)
    }
  }, [visible])

  useEffect(() => {
    if (!visible || !drawn || !dataReady || ready) return
    let active = true
    const fontsReady = document.fonts?.ready ?? Promise.resolve()
    const assets = [fontsReady, ...Array.from(document.images, waitForImage)]
    void Promise.allSettled(assets).then(() => {
      if (active) setReady(true)
    })
    return () => {
      active = false
    }
  }, [visible, drawn, dataReady, ready])

  useEffect(() => {
    if (!visible || !ready) return
    const timer = window.setTimeout(() => {
      markIntroSeen()
      setVisible(false)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [visible, ready])

  function dismiss() {
    markIntroSeen()
    setVisible(false)
  }

  return { visible, ready, dismiss }
}
