// @vitest-environment jsdom
import { cleanup, screen } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { GITHUB_REPO_URL } from '../src/lib/config'
import { resetIntroState } from '../src/lib/usePageIntro'
import { FEATURES } from '../src/lib/writeupContent'
import { WriteupPage } from '../src/pages/WriteupPage'
import { setupTestEnv } from './testUtils'

const { mount, dismissIntro } = setupTestEnv()

it('renders every writeup section with its heading', () => {
  mount(<WriteupPage />, ['/'])

  expect(screen.getByRole('heading', { level: 1, name: 'Hey guys!' })).toBeTruthy()
  expect(screen.getByText('So, this is what I built.')).toBeTruthy()
  expect(screen.getByText('How I built it')).toBeTruthy()
  expect(screen.getByText('What if James has vouched for 1,000 people?')).toBeTruthy()
  for (const name of ['Limitations', 'One more thing', 'Anyways, have a look.']) {
    expect(screen.getByRole('heading', { level: 2, name })).toBeTruthy()
  }
})

it('links the section nav to anchors, the demo to /demo, and the repo to GitHub', () => {
  mount(<WriteupPage />, ['/'])

  expect(screen.getByRole('link', { name: 'Pagination' }).getAttribute('href')).toBe('#pagination')
  expect(screen.getByRole('link', { name: /see the demo/i }).getAttribute('href')).toBe('/demo')
  expect(screen.getByRole('link', { name: /open the demo/i }).getAttribute('href')).toBe('/demo')
  const githubLink = screen.getByRole('link', { name: /view on github/i })
  expect(githubLink.getAttribute('href')).toBe(GITHUB_REPO_URL)
  expect(githubLink.getAttribute('target')).toBe('_blank')
  expect(githubLink.getAttribute('rel')).toBe('noreferrer')
  expect(screen.queryByRole('button', { name: /video demo/i })).toBeNull()
})

it('has no leftover TODO placeholders', () => {
  mount(<WriteupPage />, ['/'])

  expect(screen.queryByText(/TO ?DO/)).toBeNull()
})

it('only links the nav to sections that exist', () => {
  const { container } = mount(<WriteupPage />, ['/'])

  const nav = screen.getByRole('navigation', { name: 'Article sections' })
  for (const link of nav.querySelectorAll<HTMLAnchorElement>('a[href^="#"]')) {
    expect(container.querySelector(link.getAttribute('href')!)).not.toBeNull()
  }
})

it('lists the three tables and the five Supabase functions', () => {
  mount(<WriteupPage />, ['/'])

  const tables = screen.getByRole('region', { name: 'What each table does' })
  for (const name of ['users', 'vouches', 'reviews']) {
    expect(tables.textContent).toContain(name)
  }

  const functions = screen.getByRole('region', { name: 'Supabase functions' })
  for (const name of [
    'get_member_profile',
    'get_voucher_members',
    'get_vouched_members',
    'get_member_reviews',
    'get_vouch_path',
  ]) {
    expect(functions.textContent).toContain(name)
  }
})

it('shows KikiLoader on initial load until fonts and screenshots preload, then skips it on revisit', async () => {
  resetIntroState()

  const fontsDeferred = Promise.withResolvers<void>()
  const loadFont = vi.fn(() => fontsDeferred.promise.then(() => []))
  const originalFonts = document.fonts
  Object.defineProperty(document, 'fonts', {
    configurable: true,
    value: { load: loadFont, ready: fontsDeferred.promise },
  })

  const createdImages: FakeImage[] = []
  class FakeImage {
    src = ''
    decoding = 'async'
    complete = false
    private listeners = new Map<string, Array<() => void>>()
    constructor() {
      createdImages.push(this)
    }
    triggerLoad() {
      this.complete = true
      for (const fn of this.listeners.get('load') ?? []) fn()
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

  try {
    mount(<WriteupPage />, ['/'])

    const loader = screen.getByRole('status', { name: 'Loading Kiki' })
    expect(loader.getAttribute('data-ready')).toBe('false')
    expect(loadFont).toHaveBeenCalled()
    expect(createdImages.map((img) => img.src)).toEqual(FEATURES.map((f) => f.screenshot))

    // Still not ready while fonts and images are pending.
    await Promise.resolve()
    expect(loader.getAttribute('data-ready')).toBe('false')

    // Complete fonts, images, and the eager DOM screenshot.
    fontsDeferred.resolve(undefined)
    for (const img of createdImages) img.triggerLoad()
    for (const img of Array.from(document.images)) {
      if (img.loading !== 'lazy') img.dispatchEvent(new Event('load'))
    }

    await dismissIntro()
    expect(screen.queryByRole('status', { name: 'Loading Kiki' })).toBeNull()

    // Revisiting in the same session skips the loader.
    cleanup()
    mount(<WriteupPage />, ['/'])
    expect(screen.queryByRole('status', { name: 'Loading Kiki' })).toBeNull()
  } finally {
    Object.defineProperty(document, 'fonts', { configurable: true, value: originalFonts })
  }
})
