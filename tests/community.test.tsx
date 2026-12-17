// @vitest-environment jsdom
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, MemoryRouter, Route, RouterProvider, Routes } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  getMemberProfile,
  getVouchedMembers,
  getVoucherMember,
  getVouchPath,
  NetworkIntegrityError,
  resetProfileRpcAvailability,
} from '../src/lib/community'
import { DEMO_USER_ID } from '../src/lib/config'
import { queryClient as prodQueryClient } from '../src/lib/useNetwork'
import { CommunityPage } from '../src/pages/CommunityPage'
import { MemberProfilePage } from '../src/pages/MemberProfilePage'
import { NotFoundPage } from '../src/pages/NotFoundPage'
import { ProfilePage } from '../src/pages/ProfilePage'
import { RouteErrorPage } from '../src/pages/RouteErrorPage'

const id = (n: number) => '00000000-0000-0000-0000-' + String(n).padStart(12, '0')
const date = '2026-12-15T09:45:27.248049+00:00'

function row(n: number, first_name = `Member${n}`, city: string | null = 'London') {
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
    room_image_url: '/rooms/room-1.jpg',
  }
}

const records = Array.from({ length: 41 }, (_, i) => row(i + 2))
const response = (data: unknown, status = 200) =>
  new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })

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
  sessionStorage.setItem('kiki.community.loaded', '1')
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({ matches: true }),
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

it('rejects self-vouch and multiple incoming vouchers and invalid member IDs, while accepting valid records', async () => {
  request
    .mockResolvedValueOnce(response([row(1)]))
    .mockResolvedValueOnce(response(records.slice(0, 2)))
    .mockResolvedValueOnce(response([row(2, 'Charlotte')]))
    .mockResolvedValueOnce(response([row(3, 'Sophie')]))
  for (const query of [getVouchedMembers, getVoucherMember]) {
    await expect(query(DEMO_USER_ID)).rejects.toBeInstanceOf(NetworkIntegrityError)
  }
  await expect(getMemberProfile('bad')).rejects.toThrow('Invalid member ID')

  const outgoing = await getVouchedMembers(DEMO_USER_ID)
  expect(outgoing.items.map((m) => m.firstName)).toEqual(['Charlotte'])
  const incoming = await getVoucherMember(DEMO_USER_ID)
  expect(incoming?.firstName).toBe('Sophie')
  expect(request).toHaveBeenCalledTimes(4)
})

it('falls back to users table only on PGRST202 (not other errors) and handles missing profile', async () => {
  const fallbackRow = { ...row(4, 'Maya', 'Paris'), id: id(4) }
  request
    .mockResolvedValueOnce(response({ code: '50000', message: 'Internal error' }, 500))
    .mockResolvedValueOnce(response({ code: 'PGRST202', message: 'Not found' }, 404))
    .mockResolvedValueOnce(response(fallbackRow))
    .mockResolvedValueOnce(response(null))

  await expect(getMemberProfile(id(4))).rejects.toThrow('Community request failed')
  expect(request).toHaveBeenCalledTimes(1)

  const profile = await getMemberProfile(id(4))
  expect(profile?.name).toBe('Maya Test')
  expect(profile?.city).toBe('Paris')

  expect(await getMemberProfile(id(5))).toBeNull()
  expect(request).toHaveBeenCalledTimes(4)
})

it('retains rows on page failure, retries the precise cursor, and deduplicates overlapping rows in MyNetworkSection', async () => {
  let outgoingCall = 0
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([])
    if (fn === 'get_vouched_members' && body.p_member_id === DEMO_USER_ID) {
      outgoingCall += 1
      if (outgoingCall === 1) return response(records.slice(0, 21))
      if (outgoingCall === 2) return response({ message: 'private details' }, 500)
      if (outgoingCall === 3) return response(records.slice(20))
      return response(records.slice(39))
    }
    if (fn === 'get_vouched_members') return response([])
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  await screen.findByText('Member21 Test')
  await dismissIntro()

  const more = screen.getByRole('button', { name: 'Load more' })
  expect(screen.queryByText('Member22 Test')).toBeNull()
  fireEvent.click(more)
  fireEvent.click(more)
  await screen.findByRole('alert')
  expect(screen.getByText('Member21 Test')).toBeTruthy()
  expect(document.body.textContent).not.toContain('private details')

  fireEvent.click(screen.getByText('Retry'))
  await screen.findByText('Member41 Test')
  fireEvent.click(screen.getByRole('button', { name: 'Load more' }))
  await screen.findByText('Member42 Test')
  expect(screen.queryByRole('button', { name: 'Load more' })).toBeNull()
  expect(screen.getAllByText('Member41 Test')).toHaveLength(1)

  const outgoingParams = request.mock.calls
    .filter(([url, init]) => {
      const fn = String(url).split('/').pop()
      return fn === 'get_vouched_members' && JSON.parse(String(init?.body)).p_member_id === DEMO_USER_ID
    })
    .map(([, init]) => JSON.parse(String(init?.body)))

  expect(outgoingParams).toHaveLength(4)
  expect(outgoingParams[1]).toMatchObject({ p_limit: 20, p_cursor_date: date, p_cursor_id: id(121) })
  expect(outgoingParams[2]).toEqual(outgoingParams[1])
  expect(outgoingParams[3].p_cursor_id).toBe(id(141))
})

it('deduplicates extended network members across multiple friends and excludes direct connections', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members' && body.p_member_id === DEMO_USER_ID) {
      return response([row(3, 'Sophie')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(2)) {
      return response([row(3, 'Sophie'), row(4, 'Oliver')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(3)) {
      return response([row(4, 'Oliver')])
    }
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  await screen.findByText('Oliver Test')
  await dismissIntro()

  expect(screen.getByText('Vouched for by Charlotte & Sophie')).toBeTruthy()
  expect(screen.getAllByText('Sophie Test')).toHaveLength(1)
})

it('explores the invitation tree via dedicated profile pages and caches Back navigation', async () => {
  const people = [
    row(1, 'Rodger'),
    row(2, 'Charlotte'),
    row(3, 'Oliver', 'Paris'),
    row(4, 'Liam'),
    row(5, 'Sophie'),
  ]
  const parent = [2, 0, 2, 3, 1]
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_vouch_path') {
      const target = Number(body.p_target_id.slice(-2))
      if (target === 2) {
        return response([
          {
            step_index: 0,
            user_id: id(1),
            first_name: 'Rodger',
            last_name: 'Test',
            avatar_url: null,
            country_code: 'GB',
            edge_direction: null,
          },
          {
            step_index: 1,
            user_id: id(2),
            first_name: 'Charlotte',
            last_name: 'Test',
            avatar_url: null,
            country_code: 'GB',
            edge_direction: 'vouched_for_prev',
          },
        ])
      }
      if (target === 3) {
        return response([
          {
            step_index: 0,
            user_id: id(1),
            first_name: 'Rodger',
            last_name: 'Test',
            avatar_url: null,
            country_code: 'GB',
            edge_direction: null,
          },
          {
            step_index: 1,
            user_id: id(2),
            first_name: 'Charlotte',
            last_name: 'Test',
            avatar_url: null,
            country_code: 'GB',
            edge_direction: 'vouched_for_prev',
          },
          {
            step_index: 2,
            user_id: id(3),
            first_name: 'Oliver',
            last_name: 'Test',
            avatar_url: null,
            country_code: 'GB',
            edge_direction: 'prev_vouched_for',
          },
        ])
      }
      return response([])
    }
    const index = Number(body.p_member_id.slice(-2)) - 1
    const incoming = parent[index]
    const outgoing = people.filter((_, i) => parent[i] === index + 1)
    switch (fn) {
      case 'get_member_profile':
        return response([people[index]])
      case 'get_voucher_members':
        return response(incoming ? [people[incoming - 1]] : [])
      case 'get_vouched_members':
        return response(outgoing)
      case 'get_member_reviews':
        return response([
          {
            id: id(900 + index),
            author_id: id(1),
            author_first_name: 'Rodger',
            author_last_name: 'Test',
            author_avatar_url: null,
            context: 'Stayed in Nov 2026',
            body: 'Great host!',
            created_at: date,
          },
        ])
      default:
        throw new Error('Unexpected request: ' + fn)
    }
  })

  mount(
    <Routes>
      <Route path="/" element={<CommunityPage />} />
      <Route path="/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
  )
  await screen.findByText('Sophie Test')
  await dismissIntro()
  expect(await screen.findByText('Oliver Test')).toBeTruthy()
  fireEvent.click(screen.getByText('Oliver Test'))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(await screen.findByText('2nd degree, through Charlotte')).toBeTruthy()
  expect(screen.getByText('Hosts a room in Earlsfield, Paris')).toBeTruthy()
  expect(await screen.findByText('Mutuals with Charlotte')).toBeTruthy()
  expect(await screen.findByText('Personal info')).toBeTruthy()
  expect(await screen.findByText('Great host!')).toBeTruthy()
  expect(screen.getByText('Request to book')).toBeTruthy()

  fireEvent.click(screen.getAllByText('Charlotte')[0])
  expect(await screen.findByText('How you know Charlotte')).toBeTruthy()
  const count = request.mock.calls.length
  fireEvent.click(screen.getByLabelText('Back'))
  expect(await screen.findByText('Mutuals with Charlotte')).toBeTruthy()
  expect(request).toHaveBeenCalledTimes(count)
})

it('does not fan out extended network RPCs when loading a member profile directly', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') return response([row(Number(body.p_member_id.slice(-2)))])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members') {
      expect(body.p_member_id).toBe(DEMO_USER_ID)
      return response([row(5, 'Sophie')])
    }
    if (fn === 'get_member_reviews') return response([])
    if (fn === 'get_vouch_path') return response([])
    throw new Error('Unexpected request: ' + fn)
  })

  mount(
    <Routes>
      <Route path="/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/members/${id(3)}`],
  )
  expect(await screen.findByText('Member3 Test')).toBeTruthy()
  expect(await screen.findByText('No reviews yet.')).toBeTruthy()
})

it('handles invalid member IDs and unknown routes cleanly', async () => {
  request.mockImplementation(async (url) => {
    const fn = String(url).split('/').pop()
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([])
    if (fn === 'get_vouched_members') return response([])
    throw new Error('Unexpected request: ' + fn)
  })

  mount(
    <Routes>
      <Route path="/members/:memberId" element={<MemberProfilePage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>,
    ['/members/not-a-uuid'],
  )
  expect(await screen.findByText('This member couldn’t be found.')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()

  cleanup()
  mount(
    <Routes>
      <Route path="/" element={<CommunityPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>,
    ['/unknown-page'],
  )
  expect(screen.getByText('Page not found')).toBeTruthy()
})

it('ignores a late response after the selected member changes', async () => {
  const late = Promise.withResolvers<Response>()
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile' && body.p_member_id === id(2)) return late.promise
    if (fn === 'get_member_profile' && body.p_member_id === id(3)) return response([row(3, 'Oliver')])
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    return response([])
  })

  const view = mount(<MemberProfilePage forcedMemberId={id(2)} />)
  view.rerender(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <MemberProfilePage forcedMemberId={id(3)} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  await screen.findByText('Oliver Test')
  late.resolve(response([row(2, 'Charlotte')]))
  await waitFor(() => expect(client.isFetching()).toBe(0))
  expect(screen.queryByText('Charlotte Test')).toBeNull()
})

it('opens dialogs and handles both clipboard success and clipboard failure honestly', async () => {
  request.mockImplementation(async (url) => {
    switch (String(url).split('/').pop()) {
      case 'get_member_profile':
        return response([row(1, 'Rodger')])
      case 'get_voucher_members':
        return response([row(2, 'Charlotte')])
      case 'get_vouched_members':
        return response([])
      default:
        throw new Error('Unexpected request')
    }
  })

  mount(<CommunityPage />)
  await screen.findByText('AB123')
  await dismissIntro()

  fireEvent.click(screen.getByText('How does this work?'))
  expect(within(screen.getByRole('dialog')).getByText('How do invite codes work?')).toBeTruthy()
  fireEvent.click(within(screen.getByRole('dialog')).getByText('Got it'))

  fireEvent.click(screen.getByText('Copy'))
  const copyDialog = await screen.findByRole('dialog')
  expect(within(copyDialog).getByText('Invite code copied')).toBeTruthy()
  expect(within(copyDialog).getByText('Remember, Kiki’s invite-only')).toBeTruthy()
  fireEvent.click(within(copyDialog).getByText('Got it'))

  fireEvent.click(screen.getByText('Invite a friend'))
  const inviteDialog = screen.getByRole('dialog')
  expect(within(inviteDialog).getByLabelText('Invite link')).toBeTruthy()
  fireEvent.click(within(inviteDialog).getByRole('button', { name: 'Copy' }))
  expect(await within(inviteDialog).findByRole('button', { name: 'Copied' })).toBeTruthy()

  writeText.mockRejectedValueOnce(new Error('denied'))
  fireEvent.click(within(inviteDialog).getByRole('button', { name: 'Copied' }))
  expect(
    await within(inviteDialog).findByText('Clipboard unavailable — select and copy the link above.'),
  ).toBeTruthy()
  fireEvent.click(within(inviteDialog).getByLabelText('Close'))

  writeText.mockRejectedValueOnce(new Error('denied'))
  fireEvent.click(screen.getByText('Copy'))
  const failedCopyDialog = await screen.findByRole('dialog')
  expect(within(failedCopyDialog).getByText('Copy your invite code manually')).toBeTruthy()
})

it('keeps the Kiki loader visible until all page data finishes loading', async () => {
  sessionStorage.removeItem('kiki.community.loaded')
  const extendedDeferred = Promise.withResolvers<Response>()
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const memberId = JSON.parse(String(init?.body)).p_member_id
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members' && memberId === DEMO_USER_ID) return response([])
    if (fn === 'get_vouched_members' && memberId === id(2)) return extendedDeferred.promise
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  const loader = screen.getByRole('status', { name: 'Loading Kiki' })
  await waitFor(() => expect(request).toHaveBeenCalledTimes(4))
  expect(loader.getAttribute('data-ready')).toBe('false')
  extendedDeferred.resolve(response([row(3, 'Amber')]))
  await dismissIntro()
  expect(screen.queryByRole('status', { name: 'Loading Kiki' })).toBeNull()

  cleanup()
  mount(<CommunityPage />)
  expect(screen.queryByRole('status', { name: 'Loading Kiki' })).toBeNull()
})

it('navigates to Rodger profile page from the bottom nav', async () => {
  request.mockImplementation(async (url) => {
    const fn = String(url).split('/').pop()
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members') return response([])
    if (fn === 'get_member_reviews') {
      return response([
        {
          id: id(901),
          author_id: id(2),
          author_first_name: 'Charlotte',
          author_last_name: 'Test',
          author_avatar_url: null,
          context: 'Vouched in Dec 2026',
          body: 'Great flatmate!',
          created_at: date,
        },
      ])
    }
    throw new Error('Unexpected request: ' + fn)
  })

  mount(
    <Routes>
      <Route path="/" element={<CommunityPage />} />
      <Route path="/members/:memberId" element={<MemberProfilePage />} />
      <Route path="/profile" element={<ProfilePage />} />
    </Routes>,
  )
  await screen.findByText('AB123')
  await dismissIntro()
  fireEvent.click(screen.getByRole('link', { name: 'Profile' }))
  expect(await screen.findByText('Your profile')).toBeTruthy()
  expect(await screen.findByText('What people say about you')).toBeTruthy()
  expect(screen.getByText('Great flatmate!')).toBeTruthy()
  expect(screen.getByText('Manage listing')).toBeTruthy()
  expect(screen.queryByText(/How you know/i)).toBeNull()
  fireEvent.click(screen.getByRole('link', { name: 'Community' }))
  expect(await screen.findByText('AB123')).toBeTruthy()
})

it('does not close and reopen InfoDialog when copying the invite link, and closes on cancel/backdrop', async () => {
  request.mockImplementation(async (url) => {
    switch (String(url).split('/').pop()) {
      case 'get_member_profile':
        return response([row(1, 'Rodger')])
      case 'get_voucher_members':
        return response([])
      case 'get_vouched_members':
        return response([])
      default:
        throw new Error('Unexpected request')
    }
  })

  mount(<CommunityPage />)
  await screen.findByText('AB123')
  await dismissIntro()

  fireEvent.click(screen.getByText('Invite a friend'))
  const dialog = screen.getByRole('dialog')
  expect(showModalSpy).toHaveBeenCalledTimes(1)
  expect(closeDialogSpy).toHaveBeenCalledTimes(0)

  fireEvent.click(within(dialog).getByRole('button', { name: 'Copy' }))
  expect(await within(dialog).findByRole('button', { name: 'Copied' })).toBeTruthy()
  expect(showModalSpy).toHaveBeenCalledTimes(1)
  expect(closeDialogSpy).toHaveBeenCalledTimes(0)

  fireEvent.click(within(dialog).getByLabelText('Invite link'))
  expect(screen.getByRole('dialog')).toBeTruthy()

  fireEvent.click(dialog)
  expect(screen.queryByRole('dialog')).toBeNull()

  fireEvent.click(screen.getByText('How does this work?'))
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('hides extended network empty state while loading, shows it when truly empty, and retries only failed queries', async () => {
  const vouchedDeferred = Promise.withResolvers<Response>()
  let charlotteCalls = 0
  let sophieCalls = 0

  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members' && body.p_member_id === DEMO_USER_ID) {
      return vouchedDeferred.promise
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(2)) {
      charlotteCalls += 1
      return response([row(4, 'Oliver')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(3)) {
      sophieCalls += 1
      if (sophieCalls === 1) return response({ message: 'boom' }, 500)
      return response([row(5, 'Mia')])
    }
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  await waitFor(() => expect(request).toHaveBeenCalled())
  expect(screen.queryByText('No one in your extended network yet.')).toBeNull()

  vouchedDeferred.resolve(response([row(3, 'Sophie')]))
  await screen.findByText('Oliver Test')
  await dismissIntro()
  await screen.findByRole('alert')
  expect(charlotteCalls).toBe(1)
  expect(sophieCalls).toBe(1)

  fireEvent.click(screen.getByText('Retry'))
  await screen.findByText('Mia Test')
  expect(charlotteCalls).toBe(1)
  expect(sophieCalls).toBe(2)

  cleanup()
  client.clear()
  request.mockImplementation(async (url) => {
    const fn = String(url).split('/').pop()
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members') return response([])
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  await screen.findByText('Charlotte Test')
  await dismissIntro()
  expect(screen.getByText('No one in your extended network yet.')).toBeTruthy()
})

it('renders RouteErrorPage for runtime errors vs 404 responses, handles location/room copy symmetrically, and falls back to / on deep-link Back', async () => {
  const Boom = () => {
    throw new Error('Chunk load failed')
  }
  const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})
  const badRouter = createMemoryRouter(
    [{ path: '/', ErrorBoundary: RouteErrorPage, Component: Boom }],
    { initialEntries: ['/'] },
  )
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={badRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Something went wrong')).toBeTruthy()
  expect(screen.queryByText('Page not found')).toBeNull()

  cleanup()
  request.mockImplementation(async () => response([row(1, 'Rodger')]))
  const notFoundRouter = createMemoryRouter(
    [
      {
        path: '/',
        ErrorBoundary: RouteErrorPage,
        loader: () => {
          throw new Response('Not Found', { status: 404 })
        },
        HydrateFallback: () => null,
        Component: () => null,
      },
    ],
    { initialEntries: ['/'] },
  )
  render(
    <QueryClientProvider client={client}>
      <RouterProvider router={notFoundRouter} />
    </QueryClientProvider>,
  )
  expect(await screen.findByText('Page not found')).toBeTruthy()
  expect(screen.queryByText('Something went wrong')).toBeNull()
  errorSpy.mockRestore()

  cleanup()
  client.clear()
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') {
      const n = Number(body.p_member_id.slice(-2))
      if (n === 3) return response([{ ...row(3, 'Alex', null), neighborhood: null }])
      if (n === 4) {
        return response([
          { ...row(4, 'Nina', 'Berlin'), neighborhood: 'Mitte', room_price_per_night: null, room_image_url: null },
        ])
      }
      return response([row(1, 'Rodger')])
    }
    return response([])
  })

  mount(
    <Routes>
      <Route path="/" element={<div>Community Home</div>} />
      <Route path="/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/members/${id(3)}`],
  )
  expect(await screen.findByText('Alex Test')).toBeTruthy()
  expect(screen.queryByText(/Lives in|Hosts a room/)).toBeNull()
  fireEvent.click(screen.getByLabelText('Back'))
  expect(await screen.findByText('Community Home')).toBeTruthy()

  cleanup()
  client.clear()
  mount(
    <Routes>
      <Route path="/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/members/${id(4)}`],
  )
  expect(await screen.findByText('Lives in Mitte, Berlin')).toBeTruthy()
  expect(screen.queryByText('Request to book')).toBeNull()
})

it('enforces production queryClient retry policy (retries transient errors once, never NetworkIntegrityError)', () => {
  const retry = prodQueryClient.getDefaultOptions().queries?.retry
  expect(typeof retry).toBe('function')
  if (typeof retry === 'function') {
    expect(retry(0, new Error('network'))).toBe(true)
    expect(retry(1, new Error('network'))).toBe(false)
    expect(retry(0, new NetworkIntegrityError())).toBe(false)
  }
})

it('opens copied dialog when clipboard settles uninterrupted, but ignores stale resolution if another dialog opens first', async () => {
  request.mockImplementation(async (url) => {
    switch (String(url).split('/').pop()) {
      case 'get_member_profile':
        return response([row(1, 'Rodger')])
      case 'get_voucher_members':
        return response([])
      case 'get_vouched_members':
        return response([])
      default:
        throw new Error('Unexpected request')
    }
  })

  mount(<CommunityPage />)
  await screen.findByText('AB123')
  await dismissIntro()

  const normalCopy = Promise.withResolvers<void>()
  writeText.mockReturnValueOnce(normalCopy.promise)
  fireEvent.click(screen.getByText('Copy'))
  expect(screen.queryByRole('dialog')).toBeNull()
  normalCopy.resolve(undefined)
  expect(await screen.findByText('Invite code copied')).toBeTruthy()
  fireEvent.click(within(screen.getByRole('dialog')).getByText('Got it'))

  const staleCopy = Promise.withResolvers<void>()
  writeText.mockReturnValueOnce(staleCopy.promise)
  fireEvent.click(screen.getByText('Copy'))
  fireEvent.click(screen.getByText('How does this work?'))
  expect(within(screen.getByRole('dialog')).getByText('How do invite codes work?')).toBeTruthy()

  staleCopy.resolve(undefined)
  await Promise.resolve()
  expect(within(screen.getByRole('dialog')).getByText('How do invite codes work?')).toBeTruthy()
})

it('sorts out-of-order vouch path rows by step_index and handles all edge directions', async () => {
  request.mockResolvedValueOnce(
    response([
      {
        step_index: 2,
        user_id: id(3),
        first_name: 'Oliver',
        last_name: 'Test',
        avatar_url: null,
        country_code: 'GB',
        edge_direction: 'prev_vouched_for',
      },
      {
        step_index: 0,
        user_id: id(1),
        first_name: 'Rodger',
        last_name: 'Test',
        avatar_url: null,
        country_code: 'GB',
        edge_direction: null,
      },
      {
        step_index: 1,
        user_id: id(2),
        first_name: 'Charlotte',
        last_name: 'Test',
        avatar_url: null,
        country_code: 'GB',
        edge_direction: 'vouched_for_prev',
      },
    ]),
  )

  const path = await getVouchPath(id(1), id(3))
  expect(path.map((n) => [n.stepIndex, n.firstName])).toEqual([
    [0, 'Rodger'],
    [1, 'Charlotte'],
    [2, 'Oliver'],
  ])
})
