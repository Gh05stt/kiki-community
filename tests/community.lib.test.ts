// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import {
  getMemberProfile,
  getVouchedMembers,
  getVoucherMember,
  getVouchPath,
  NetworkIntegrityError,
} from '../src/lib/community'
import { DEMO_USER_ID } from '../src/lib/config'
import { SupabaseConfigError } from '../src/lib/supabase'
import { queryClient as prodQueryClient } from '../src/lib/useNetwork'
import { id, records, response, row, setupTestEnv } from './testUtils'

const { request } = setupTestEnv()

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
  expect(profile?.area).toBe('Earlsfield, Paris')
  expect(profile?.hostsRoom).toBe(true)

  expect(await getMemberProfile(id(5))).toBeNull()
  expect(request).toHaveBeenCalledTimes(4)
})

it('deduplicates concurrent initial PGRST202 probes so only one failing RPC fires', async () => {
  const probeDeferred = Promise.withResolvers<Response>()
  let rpcCalls = 0
  request.mockImplementation(async (url) => {
    const urlStr = String(url)
    if (urlStr.includes('/rpc/get_member_profile')) {
      rpcCalls += 1
      return probeDeferred.promise
    }
    if (urlStr.includes(id(1))) return response({ ...row(1, 'Rodger'), id: id(1) })
    if (urlStr.includes(id(2))) return response({ ...row(2, 'Charlotte'), id: id(2) })
    throw new Error('Unexpected request: ' + urlStr)
  })

  const first = getMemberProfile(id(1))
  const second = getMemberProfile(id(2))
  probeDeferred.resolve(response({ code: 'PGRST202', message: 'Not found' }, 404))

  const [p1, p2] = await Promise.all([first, second])
  expect(rpcCalls).toBe(1)
  expect(p1?.firstName).toBe('Rodger')
  expect(p2?.firstName).toBe('Charlotte')
})

it('throws SupabaseConfigError when environment variables are missing', async () => {
  vi.stubEnv('VITE_SUPABASE_URL', '')
  vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', '')
  await expect(getMemberProfile(id(1))).rejects.toBeInstanceOf(SupabaseConfigError)
  expect(request).not.toHaveBeenCalled()
})

it('enforces production queryClient retry policy (retries transient errors once, never integrity or config errors)', () => {
  const retry = prodQueryClient.getDefaultOptions().queries?.retry
  expect(typeof retry).toBe('function')
  if (typeof retry === 'function') {
    expect(retry(0, new Error('network'))).toBe(true)
    expect(retry(1, new Error('network'))).toBe(false)
    expect(retry(0, new NetworkIntegrityError())).toBe(false)
    expect(retry(0, new SupabaseConfigError())).toBe(false)
  }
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

it('rejects uppercase UUID self-vouches, non-tree V-shape vouch paths, and preserves astral initials', async () => {
  const upperId = '00000000-0000-0000-0000-00000000000A'
  const lowerRow = { ...row(10, '𠀀lex'), user_id: upperId.toLowerCase() }
  request
    .mockResolvedValueOnce(response([lowerRow]))
    .mockResolvedValueOnce(response([lowerRow]))
    .mockResolvedValueOnce(
      response([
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
          edge_direction: 'prev_vouched_for',
        },
        {
          step_index: 2,
          user_id: id(3),
          first_name: 'Oliver',
          last_name: 'Test',
          avatar_url: null,
          country_code: 'GB',
          edge_direction: 'vouched_for_prev',
        },
      ]),
    )
    .mockResolvedValueOnce(response([lowerRow]))

  await expect(getVouchedMembers(upperId)).rejects.toBeInstanceOf(NetworkIntegrityError)
  await expect(getVoucherMember(upperId)).rejects.toBeInstanceOf(NetworkIntegrityError)
  await expect(getVouchPath(id(1), id(3))).rejects.toBeInstanceOf(NetworkIntegrityError)

  const profile = await getMemberProfile(id(10))
  expect(profile?.initials).toBe('𠀀T')
})
