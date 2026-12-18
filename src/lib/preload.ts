export const DEFAULT_PRELOAD_FONTS = [
  '400 1em "Inter Variable"',
  '600 1em "Inter Variable"',
  '700 1em "Inter Variable"',
  '800 1em "Inter Variable"',
] as const

export interface PreloadOptions {
  /** Font specs to explicitly load before waiting on `document.fonts.ready`. */
  fonts?: readonly string[]
  /** Image URLs to eagerly fetch and decode before revealing the page. */
  images?: readonly string[]
  /** Whether to wait for eager `document.images` currently in the DOM. Defaults to true. */
  waitForDocumentImages?: boolean
  /** Whether to wait for `document.readyState === 'complete'`. Defaults to true. */
  waitForWindowLoad?: boolean
  /** Safety cap in milliseconds so a stalled asset never blocks the page forever. Defaults to 6000. */
  timeoutMs?: number
}

function waitForWindowLoad(): Promise<void> {
  if (typeof document === 'undefined' || document.readyState === 'complete') {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    window.addEventListener('load', () => resolve(), { once: true })
  })
}

async function preloadFonts(fonts: readonly string[]): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return
  const loads =
    typeof document.fonts.load === 'function'
      ? fonts.map((font) => document.fonts.load(font).catch(() => []))
      : []
  await Promise.allSettled(loads)
  if (document.fonts.ready) {
    await document.fonts.ready.catch(() => {})
  }
}

function decodeImage(image: HTMLImageElement): Promise<void> {
  return typeof image.decode === 'function' ? image.decode().catch(() => {}) : Promise.resolve()
}

function waitForImageElement(image: HTMLImageElement): Promise<void> {
  if (!image.currentSrc && !image.getAttribute('src')) return Promise.resolve()
  if (image.complete) return decodeImage(image)
  if (image.loading === 'lazy') return Promise.resolve()
  return new Promise<void>((resolve) => {
    const done = () => {
      void decodeImage(image).finally(resolve)
    }
    image.addEventListener('load', done, { once: true })
    image.addEventListener('error', () => resolve(), { once: true })
  })
}

function preloadImageUrl(src: string): Promise<void> {
  if (typeof Image === 'undefined' || !src) return Promise.resolve()
  const image = new Image()
  image.decoding = 'async'
  return new Promise<void>((resolve) => {
    let settled = false
    const finish = (decode: boolean) => {
      if (settled) return
      settled = true
      if (decode) {
        void decodeImage(image).finally(resolve)
      } else {
        resolve()
      }
    }
    image.addEventListener('load', () => finish(true), { once: true })
    image.addEventListener('error', () => finish(false), { once: true })
    image.src = src
    if (image.complete) finish(true)
  })
}

function waitForNextPaint(): Promise<void> {
  if (typeof window === 'undefined' || typeof window.requestAnimationFrame !== 'function') {
    return Promise.resolve()
  }
  return new Promise((resolve) => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => resolve())
    })
  })
}

/** Preloads fonts, images, and page resources, then waits for a painted frame before resolving. */
export async function preloadPage({
  fonts = DEFAULT_PRELOAD_FONTS,
  images = [],
  waitForDocumentImages = true,
  waitForWindowLoad: waitLoad = true,
  timeoutMs = 6000,
}: PreloadOptions = {}): Promise<void> {
  const uniqueUrls = [...new Set(images.filter(Boolean))]
  const tasks: Promise<unknown>[] = [preloadFonts(fonts), ...uniqueUrls.map(preloadImageUrl)]

  if (waitLoad) {
    tasks.push(waitForWindowLoad())
  }
  if (waitForDocumentImages && typeof document !== 'undefined') {
    tasks.push(...Array.from(document.images, waitForImageElement))
  }

  const allAssets = Promise.allSettled(tasks).then(() => waitForNextPaint())

  if (timeoutMs <= 0 || typeof window === 'undefined') {
    await allAssets
    return
  }

  let timer: number | undefined
  const timeout = new Promise<void>((resolve) => {
    timer = window.setTimeout(resolve, timeoutMs)
  })

  try {
    await Promise.race([allAssets, timeout])
  } finally {
    if (timer !== undefined) window.clearTimeout(timer)
  }
}
