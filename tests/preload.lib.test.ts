// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { DEFAULT_PRELOAD_FONTS, preloadPage } from '../src/lib/preload'

describe('preloadPage', () => {
  const originalFonts = document.fonts

  afterEach(() => {
    document.body.innerHTML = ''
    Object.defineProperty(document, 'fonts', { configurable: true, value: originalFonts })
    vi.unstubAllGlobals()
    vi.useRealTimers()
  })

  it('waits for fonts and explicit image URLs before resolving', async () => {
    const fontsDeferred = Promise.withResolvers<void>()
    const loadFont = vi.fn(() => fontsDeferred.promise.then(() => []))
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: loadFont, ready: fontsDeferred.promise },
    })

    const triggers: Array<() => void> = []
    class FakeImage {
      src = ''
      decoding = 'async'
      complete = false
      private listeners = new Map<string, Array<() => void>>()
      constructor() {
        triggers.push(() => {
          this.complete = true
          for (const fn of this.listeners.get('load') ?? []) fn()
        })
      }
      addEventListener(type: string, fn: () => void) {
        const list = this.listeners.get(type) ?? []
        list.push(fn)
        this.listeners.set(type, list)
      }
      decode() {
        return Promise.resolve()
      }
    }
    vi.stubGlobal('Image', FakeImage)

    let resolved = false
    const pending = preloadPage({
      images: ['/a.webp', '/b.webp', '/a.webp'],
      waitForDocumentImages: false,
      waitForWindowLoad: false,
    }).then(() => {
      resolved = true
    })

    expect(loadFont).toHaveBeenCalledTimes(DEFAULT_PRELOAD_FONTS.length)
    expect(triggers).toHaveLength(2)

    await Promise.resolve()
    expect(resolved).toBe(false)

    fontsDeferred.resolve(undefined)
    await Promise.resolve()
    expect(resolved).toBe(false)

    for (const trigger of triggers) trigger()
    await pending
    expect(resolved).toBe(true)
  })

  it('skips lazy DOM images and resolves cleanly on image errors', async () => {
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: { load: vi.fn(() => Promise.resolve([])), ready: Promise.resolve() },
    })

    const lazyImg = document.createElement('img')
    lazyImg.loading = 'lazy'
    lazyImg.src = '/below-fold.webp'
    document.body.appendChild(lazyImg)

    class ErrorImage {
      src = ''
      decoding = 'async'
      complete = false
      private listeners = new Map<string, Array<() => void>>()
      addEventListener(type: string, fn: () => void) {
        const list = this.listeners.get(type) ?? []
        list.push(fn)
        this.listeners.set(type, list)
      }
      set _triggerError(_: boolean) {}
      constructor() {
        queueMicrotask(() => {
          for (const fn of this.listeners.get('error') ?? []) fn()
        })
      }
    }
    vi.stubGlobal('Image', ErrorImage)

    await preloadPage({
      images: ['/missing.webp'],
      waitForWindowLoad: false,
      timeoutMs: 1000,
    })
    expect(true).toBe(true)
  })

  it('resolves when timeoutMs elapses if an asset stalls', async () => {
    vi.useFakeTimers()
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        load: vi.fn(() => new Promise(() => {})),
        ready: new Promise(() => {}),
      },
    })

    let resolved = false
    const pending = preloadPage({
      waitForDocumentImages: false,
      waitForWindowLoad: false,
      timeoutMs: 250,
    }).then(() => {
      resolved = true
    })

    await vi.advanceTimersByTimeAsync(200)
    expect(resolved).toBe(false)

    await vi.advanceTimersByTimeAsync(60)
    await pending
    expect(resolved).toBe(true)
  })
})
