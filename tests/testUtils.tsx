import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { afterEach, beforeEach, expect, vi } from 'vitest'
import { resetProfileRpcAvailability } from '../src/lib/community'
import { markAllIntrosSeen } from '../src/lib/usePageIntro'

export const id = (n: number) => '00000000-0000-0000-0000-' + String(n).padStart(12, '0')
export const date = '2026-12-15T09:45:27.248049+00:00'

export function row(n: number, first_name = `Member${n}`, city: string | null = 'London') {
  return {
    user_id: id(n),
    first_name,
    last_name: 'Test',
    avatar_url: null,
    city,
    country_code: null,
    accepted_at: date,
    vouch_id: id(100 + n),
    created_at: date,
    bio: `Bio for ${first_name}`,
    age: 28,
    gender: 'Female',
    nationality: 'British',
    hometown: 'From London, UK',
    occupation: 'Designer',
    languages: 'English',
    neighborhood: 'Earlsfield',
    room_price_per_night: 40,
    room_image_url: `/rooms/room-${n}.jpg`,
  }
}

export const records = Array.from({ length: 41 }, (_, i) => row(i + 2))

export const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

export function setupTestEnv() {
  const request = vi.fn<typeof fetch>()
  const writeText = vi.fn<(text: string) => Promise<void>>()
  const showModalSpy = vi.fn()
  const closeDialogSpy = vi.fn()
  const client = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000, retry: false } },
  })

  function mount(node: ReactNode, initialEntries: string[] = ['/']) {
    return render(
      <QueryClientProvider client={client}>
        <MemoryRouter initialEntries={initialEntries}>{node}</MemoryRouter>
      </QueryClientProvider>,
    )
  }

  async function dismissIntro() {
    const intro = screen.getByRole('status', { name: 'Loading Kiki' })
    await waitFor(() => expect(intro.getAttribute('data-ready')).toBe('true'))
    fireEvent(intro, new Event('transitionend', { bubbles: true }))
  }

  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'test-publishable-key')
    vi.stubGlobal('fetch', request)
    markAllIntrosSeen()
    Object.defineProperty(window, 'matchMedia', {
      writable: true,
      value: (query: string) => ({
        matches: true,
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
    })
    window.scrollTo = vi.fn()
    writeText.mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    })
    HTMLDialogElement.prototype.showModal = function () {
      showModalSpy()
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      closeDialogSpy()
      this.open = false
    }
  })

  afterEach(() => {
    cleanup()
    client.clear()
    resetProfileRpcAvailability()
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
    request.mockReset()
    writeText.mockReset()
    showModalSpy.mockReset()
    closeDialogSpy.mockReset()
  })

  return { request, writeText, showModalSpy, closeDialogSpy, client, mount, dismissIntro }
}
