// @vitest-environment jsdom
import { QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { expect, it } from 'vitest'
import { DemoLayout } from '../src/components/DemoLayout'
import { getMemberProfile } from '../src/lib/community'
import { DEMO_USER_ID } from '../src/lib/config'
import { CommunityPage } from '../src/pages/CommunityPage'
import { MemberProfilePage } from '../src/pages/MemberProfilePage'
import { NotFoundPage } from '../src/pages/NotFoundPage'
import { ProfilePage } from '../src/pages/ProfilePage'
import { date, id, response, row, setupTestEnv } from './testUtils'

const { request, client, mount } = setupTestEnv()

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
      <Route path="/demo" element={<CommunityPage />} />
      <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    ['/demo'],
  )
  await screen.findByText('Sophie Test')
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
      <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/demo/members/${id(3)}`],
  )
  expect(await screen.findByText('Member3 Test')).toBeTruthy()
  expect(await screen.findByText('No reviews yet.')).toBeTruthy()
})

it('handles invalid member IDs and malformed percent-encoding cleanly without crashing CommunityNav', async () => {
  request.mockImplementation(async (url) => {
    const fn = String(url).split('/').pop()
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([])
    if (fn === 'get_vouched_members') return response([])
    throw new Error('Unexpected request: ' + fn)
  })

  mount(
    <Routes>
      <Route element={<DemoLayout />}>
        <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>,
    ['/demo/members/not-a-uuid'],
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'Member not found' })).toBeTruthy()
  expect(screen.getByText('This member couldn’t be found.')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()

  cleanup()
  mount(
    <Routes>
      <Route element={<DemoLayout />}>
        <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
      </Route>
      <Route path="*" element={<NotFoundPage />} />
    </Routes>,
    ['/demo/members/%E0%A4%A'],
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'Member not found' })).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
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

  // Prime RPC availability as on a live session so id(2) is tested as a slow navigation, not the cold-start probe.
  await getMemberProfile(DEMO_USER_ID)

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

it('navigates to Rodger profile page from the bottom nav and sets aria-current accurately', async () => {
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
      <Route element={<DemoLayout />}>
        <Route path="/demo" element={<CommunityPage />} />
        <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
        <Route path="/demo/profile" element={<ProfilePage />} />
      </Route>
    </Routes>,
    ['/demo'],
  )
  await screen.findByText('AB123')
  expect(screen.getByRole('link', { name: 'Community' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBeNull()

  fireEvent.click(screen.getByRole('link', { name: 'Profile' }))
  expect(await screen.findByText('Your profile')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: 'Community' }).getAttribute('aria-current')).toBeNull()
  expect(await screen.findByText('What people say about you')).toBeTruthy()
  expect(screen.getByText('Great flatmate!')).toBeTruthy()
  expect(screen.getByText('Manage listing')).toBeTruthy()
  expect(screen.queryByText(/How you know/i)).toBeNull()

  fireEvent.click(screen.getByRole('link', { name: 'Community' }))
  expect(await screen.findByText('AB123')).toBeTruthy()
})

it('handles location/room copy symmetrically and falls back to /demo on deep-link Back', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') {
      const n = Number(body.p_member_id.slice(-2))
      if (n === 3) return response([{ ...row(3, 'Alex', null), neighborhood: null }])
      if (n === 4) {
        return response([
          {
            ...row(4, 'Nina', 'Berlin'),
            neighborhood: 'Mitte',
            room_price_per_night: null,
            room_image_url: null,
          },
        ])
      }
      return response([row(1, 'Rodger')])
    }
    return response([])
  })

  mount(
    <Routes>
      <Route path="/demo" element={<div>Community Home</div>} />
      <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/demo/members/${id(3)}`],
  )
  expect(await screen.findByText('Alex Test')).toBeTruthy()
  expect(screen.queryByText(/Lives in|Hosts a room/)).toBeNull()
  fireEvent.click(screen.getByLabelText('Back'))
  expect(await screen.findByText('Community Home')).toBeTruthy()

  cleanup()
  client.clear()
  mount(
    <Routes>
      <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/demo/members/${id(4)}`],
  )
  expect(await screen.findByText('Lives in Mitte, Berlin')).toBeTruthy()
  expect(screen.queryByText('Request to book')).toBeNull()
})

it('surfaces voucher errors on MemberProfilePage and retries cleanly', async () => {
  let voucherCalls = 0
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') {
      const n = Number(body.p_member_id.slice(-2))
      return response([row(n, n === 1 ? 'Rodger' : 'Oliver')])
    }
    if (fn === 'get_voucher_members' && body.p_member_id === id(3)) {
      voucherCalls += 1
      if (voucherCalls === 1) return response({ message: 'voucher db error' }, 500)
      return response([row(2, 'Charlotte')])
    }
    return response([])
  })

  mount(
    <Routes>
      <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
    </Routes>,
    [`/demo/members/${id(3)}`],
  )
  expect(await screen.findByText('Oliver Test')).toBeTruthy()
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toContain('Couldn’t load this information.')

  fireEvent.click(screen.getByRole('button', { name: 'Retry' }))
  expect(await screen.findByText('Charlotte')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()
})

it('resets MemberRoomCard image visibility when navigating from a broken room image to another member', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') {
      const n = Number(body.p_member_id.slice(-2))
      return response([row(n, n === 2 ? 'Charlotte' : n === 3 ? 'Oliver' : 'Rodger')])
    }
    return response([])
  })

  const view = mount(<MemberProfilePage forcedMemberId={id(2)} />)
  const firstImg = (await screen.findByAltText('Charlotte’s room in Earlsfield, London')) as HTMLImageElement
  fireEvent.error(firstImg)
  expect(firstImg.hidden).toBe(true)

  view.rerender(
    <QueryClientProvider client={client}>
      <MemoryRouter>
        <MemberProfilePage forcedMemberId={id(3)} />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  const secondImg = (await screen.findByAltText('Oliver’s room in Earlsfield, London')) as HTMLImageElement
  expect(secondImg.hidden).toBe(false)
})

it('shows the You know badge for direct-connection reviewers, handles not-found/section errors, and sets nav active state for uppercase UUIDs', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') {
      if (body.p_member_id.toLowerCase() === id(99)) return response([])
      const n = Number(body.p_member_id.slice(-2))
      return response([row(n, n === 1 ? 'Rodger' : n === 2 ? 'Charlotte' : 'Oliver')])
    }
    if (fn === 'get_voucher_members') {
      return response(body.p_member_id.toLowerCase() === DEMO_USER_ID ? [row(2, 'Charlotte')] : [])
    }
    if (fn === 'get_vouched_members') return response([])
    if (fn === 'get_vouch_path') return response({ message: 'path error' }, 500)
    if (fn === 'get_member_reviews') {
      return response([
        {
          id: id(902),
          author_id: id(2).toUpperCase(),
          author_first_name: 'Charlotte',
          author_last_name: 'Test',
          author_avatar_url: null,
          context: 'Stayed in Oct 2026',
          body: 'Wonderful guest!',
          created_at: date,
        },
      ])
    }
    throw new Error('Unexpected request: ' + fn)
  })

  mount(
    <Routes>
      <Route element={<DemoLayout />}>
        <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
      </Route>
    </Routes>,
    [`/demo/members/${id(3)}`],
  )

  expect(await screen.findByText('Oliver Test')).toBeTruthy()
  expect(await screen.findByText('You know')).toBeTruthy()
  expect(screen.getByText('Wonderful guest!')).toBeTruthy()
  expect(await screen.findByRole('alert')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Community' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBeNull()

  cleanup()
  mount(
    <Routes>
      <Route element={<DemoLayout />}>
        <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
      </Route>
    </Routes>,
    [`/demo/members/${id(99)}`],
  )
  expect(await screen.findByRole('heading', { level: 1, name: 'Member not found' })).toBeTruthy()

  cleanup()
  mount(
    <Routes>
      <Route element={<DemoLayout />}>
        <Route path="/demo/members/:memberId" element={<MemberProfilePage />} />
      </Route>
    </Routes>,
    [`/demo/members/${DEMO_USER_ID.toUpperCase()}`],
  )
  expect(await screen.findByText('Your profile')).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Profile' }).getAttribute('aria-current')).toBe('page')
  expect(screen.getByRole('link', { name: 'Community' }).getAttribute('aria-current')).toBeNull()
})
