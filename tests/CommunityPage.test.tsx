// @vitest-environment jsdom
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { expect, it, vi } from 'vitest'
import { DEMO_USER_ID } from '../src/lib/config'
import { resetIntroState } from '../src/lib/usePageIntro'
import { CommunityPage } from '../src/pages/CommunityPage'
import { date, id, records, response, row, setupTestEnv } from './testUtils'

const { request, writeText, showModalSpy, closeDialogSpy, client, mount, dismissIntro } =
  setupTestEnv()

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

it('renders extended network members from a valid invitation tree and rejects double-vouches', async () => {
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members' && body.p_member_id === DEMO_USER_ID) {
      return response([row(3, 'Sophie')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(2)) {
      return response([row(1, 'Rodger'), row(4, 'Oliver')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(3)) {
      return response([row(5, 'Mia')])
    }
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  expect(await screen.findByText('Oliver Test')).toBeTruthy()
  expect(await screen.findByText('Mia Test')).toBeTruthy()
  expect(screen.getByText('Vouched for by Charlotte')).toBeTruthy()
  expect(screen.getByText('Vouched for by Sophie')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBeNull()

  // Corrupt graph where two friends both claim to have vouched for Oliver.
  cleanup()
  client.clear()
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const body = JSON.parse(String(init?.body))
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return response([row(2, 'Charlotte')])
    if (fn === 'get_vouched_members' && body.p_member_id === DEMO_USER_ID) {
      return response([row(3, 'Sophie')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(2)) {
      return response([row(4, 'Oliver')])
    }
    if (fn === 'get_vouched_members' && body.p_member_id === id(3)) {
      return response([row(4, 'Oliver')])
    }
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  const alert = await screen.findByRole('alert')
  expect(alert.textContent).toContain('These invitation records are inconsistent.')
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
  expect(await screen.findByText('No one in your extended network yet.')).toBeTruthy()
})

it('opens dialogs, handles clipboard success and failure honestly, and keeps failure message visible', async () => {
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

  vi.useFakeTimers()
  try {
    writeText.mockRejectedValueOnce(new Error('denied'))
    fireEvent.click(within(inviteDialog).getByRole('button', { name: 'Copied' }))
    await vi.waitFor(() => {
      expect(
        within(inviteDialog).getByText(
          'Clipboard unavailable — select and copy the link above.',
        ),
      ).toBeTruthy()
    })
    // Error message must stay visible after the 1.8s copy-success timeout window.
    await vi.advanceTimersByTimeAsync(2500)
    expect(
      within(inviteDialog).getByText('Clipboard unavailable — select and copy the link above.'),
    ).toBeTruthy()
  } finally {
    vi.useRealTimers()
  }

  fireEvent.click(within(inviteDialog).getByLabelText('Close'))

  writeText.mockRejectedValueOnce(new Error('denied'))
  fireEvent.click(screen.getByText('Copy'))
  const failedCopyDialog = await screen.findByRole('dialog')
  expect(within(failedCopyDialog).getByText('Copy your invite code manually')).toBeTruthy()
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

  const helpTrigger = screen.getByText('How does this work?')
  helpTrigger.focus()
  fireEvent.click(helpTrigger)
  fireEvent(screen.getByRole('dialog'), new Event('cancel', { cancelable: true }))
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(document.activeElement).toBe(helpTrigger)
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

it('shows KikiLoader on first visit until primary data loads (without blocking on extended network) and skips it afterwards', async () => {
  resetIntroState()
  const voucherDeferred = Promise.withResolvers<Response>()
  const extendedDeferred = Promise.withResolvers<Response>()
  request.mockImplementation(async (url, init) => {
    const fn = String(url).split('/').pop()
    const memberId = JSON.parse(String(init?.body)).p_member_id
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    if (fn === 'get_voucher_members') return voucherDeferred.promise
    if (fn === 'get_vouched_members' && memberId === DEMO_USER_ID) return response([])
    if (fn === 'get_vouched_members' && memberId === id(2)) return extendedDeferred.promise
    throw new Error('Unexpected request: ' + fn)
  })

  mount(<CommunityPage />)
  const loader = screen.getByRole('status', { name: 'Loading Kiki' })
  await waitFor(() => expect(request).toHaveBeenCalledTimes(3))
  expect(loader.getAttribute('data-ready')).toBe('false')

  // Resolving primary data makes the loader ready even while extended network is still pending.
  voucherDeferred.resolve(response([row(2, 'Charlotte')]))
  await dismissIntro()
  expect(screen.queryByRole('status', { name: 'Loading Kiki' })).toBeNull()
  expect(screen.getByText('Charlotte Test')).toBeTruthy()

  extendedDeferred.resolve(response([row(3, 'Amber')]))
  expect(await screen.findByText('Amber Test')).toBeTruthy()

  // Even with a cleared cache, subsequent mounts in the same session skip the intro overlay.
  cleanup()
  client.clear()
  mount(<CommunityPage />)
  expect(screen.queryByRole('status', { name: 'Loading Kiki' })).toBeNull()
})

it('does not show the extended network empty state when primary network queries fail', async () => {
  request.mockImplementation(async (url) => {
    const fn = String(url).split('/').pop()
    if (fn === 'get_member_profile') return response([row(1, 'Rodger')])
    return response({ message: 'db unavailable' }, 500)
  })

  mount(<CommunityPage />)
  await waitFor(() => expect(screen.getAllByRole('alert').length).toBeGreaterThanOrEqual(2))
  expect(screen.queryByText('No one in your extended network yet.')).toBeNull()
})
