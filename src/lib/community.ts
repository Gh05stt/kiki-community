import { DEMO_USER_ID } from './config'
import type { MemberRow, ProfileDetails } from './database'
import { supabase, supabaseClientKey } from './supabase'

const PAGE_SIZE = 20
const UUID_RE = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i
type DateCursor = { date: string; id: string }

export function isValidUuid(id: string) {
  return UUID_RE.test(id)
}

export function isSameMemberId(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase()
}

export function memberPath(id: string, viewerId = DEMO_USER_ID) {
  return isSameMemberId(id, viewerId) ? '/demo/profile' : `/demo/members/${encodeURIComponent(id)}`
}

function validateId(id: string) {
  if (!isValidUuid(id)) throw new Error('Invalid member ID')
  return id
}

export class NetworkIntegrityError extends Error {
  constructor() {
    super('Inconsistent invitation network')
  }
}

function rows<T>({ data, error }: { data: T[] | null; error: unknown }) {
  if (error || !data) throw new Error('Community request failed', { cause: error })
  return data
}

const regions = new Intl.DisplayNames(['en'], { type: 'region' })
function toFlag(countryCode: string | null) {
  const country = countryCode?.toUpperCase()
  const region = country && /^[A-Z]{2}$/.test(country) ? country : null
  return {
    region,
    flag: region ? String.fromCodePoint(...Array.from(region, (c) => 127397 + c.charCodeAt(0))) : null,
  }
}

function formatName(firstName: string, lastName: string) {
  return [firstName, lastName].filter(Boolean).join(' ')
}

function formatInitials(firstName: string, lastName: string) {
  const first = [...firstName][0] ?? ''
  const last = [...lastName][0] ?? ''
  return (first + last).toUpperCase()
}

export function formatMemberSince(isoDate: string): string | null {
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toLocaleDateString('en-GB', {
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

function member(row: MemberRow) {
  const { region, flag } = toFlag(row.country_code)
  return {
    id: row.user_id,
    firstName: row.first_name,
    name: formatName(row.first_name, row.last_name),
    initials: formatInitials(row.first_name, row.last_name),
    avatar: row.avatar_url,
    city: row.city,
    location: [row.city, region && regions.of(region)].filter(Boolean).join(', '),
    flag,
  }
}
export type Member = ReturnType<typeof member>

function profile(row: MemberRow & ProfileDetails) {
  const neighborhood = row.neighborhood ?? null
  const roomPricePerNight = row.room_price_per_night ?? null
  const roomImageUrl = row.room_image_url ?? null
  return {
    ...member(row),
    bio: row.bio,
    createdAt: row.created_at,
    age: row.age ?? null,
    gender: row.gender ?? null,
    nationality: row.nationality ?? null,
    hometown: row.hometown ?? null,
    occupation: row.occupation ?? null,
    languages: row.languages ?? null,
    neighborhood,
    area: [neighborhood, row.city].filter(Boolean).join(', '),
    roomPricePerNight,
    roomImageUrl,
    hostsRoom: Boolean(roomPricePerNight && roomImageUrl),
  }
}
export type MemberProfile = ReturnType<typeof profile>

function page<T, C>(records: T[], cursor: (row: T) => C) {
  return {
    items: records.slice(0, PAGE_SIZE),
    next: records.length > PAGE_SIZE ? cursor(records[PAGE_SIZE - 1]) : null,
  }
}

// This deployment returns PGRST202 for the documented profile function.
// Only a missing function permits a single public users lookup.
const profileRpcStatus = new Map<string, boolean>()
const profileRpcProbe = new Map<string, Promise<boolean>>()
export function resetProfileRpcAvailability() {
  profileRpcStatus.clear()
  profileRpcProbe.clear()
}

async function fetchProfileFromUsers(id: string): Promise<MemberProfile | null> {
  const { data, error } = await supabase()
    .from('users')
    .select(
      'id,first_name,last_name,avatar_url,city,country_code,bio,created_at,age,gender,nationality,hometown,occupation,languages,neighborhood,room_price_per_night,room_image_url',
    )
    .eq('id', id)
    .maybeSingle()
  if (error) throw new Error('Profile request failed', { cause: error })
  return data ? profile({ ...data, user_id: data.id }) : null
}

export async function getMemberProfile(id: string): Promise<MemberProfile | null> {
  validateId(id)
  const clientKey = supabaseClientKey()
  const knownAvailable = profileRpcStatus.get(clientKey)

  if (knownAvailable === false) {
    return fetchProfileFromUsers(id)
  }

  // Wait for any in-flight first probe for this client so concurrent initial
  // profile loads don't double-fire a PGRST202 404.
  const pendingProbe = profileRpcProbe.get(clientKey)
  if (pendingProbe) {
    const available = await pendingProbe
    if (!available) return fetchProfileFromUsers(id)
  }

  if (knownAvailable === undefined && !profileRpcProbe.has(clientKey)) {
    const rpcPromise = Promise.resolve(supabase().rpc('get_member_profile', { p_member_id: id }))
    const probe = rpcPromise.then(
      (res) => {
        const available = res.error?.code !== 'PGRST202'
        if (!available) profileRpcStatus.set(clientKey, false)
        else if (!res.error) profileRpcStatus.set(clientKey, true)
        return available
      },
      () => true,
    )
    profileRpcProbe.set(clientKey, probe)
    try {
      const result = await rpcPromise
      if (result.error?.code !== 'PGRST202') {
        const profiles = rows(result)
        if (profiles.length > 1) throw new NetworkIntegrityError()
        const row = profiles[0]
        return row ? profile(row) : null
      }
      return fetchProfileFromUsers(id)
    } finally {
      if (profileRpcProbe.get(clientKey) === probe) {
        profileRpcProbe.delete(clientKey)
      }
    }
  }

  const result = await supabase().rpc('get_member_profile', { p_member_id: id })
  if (result.error?.code !== 'PGRST202') {
    const profiles = rows(result)
    if (profiles.length > 1) throw new NetworkIntegrityError()
    const row = profiles[0]
    return row ? profile(row) : null
  }
  profileRpcStatus.set(clientKey, false)
  return fetchProfileFromUsers(id)
}

export async function getVouchedMembers(id: string, cursor?: DateCursor) {
  const records = rows(
    await supabase().rpc('get_vouched_members', {
      p_member_id: validateId(id),
      p_limit: PAGE_SIZE,
      p_cursor_date: cursor?.date,
      p_cursor_id: cursor?.id,
    }),
  )
  const result = page(records, (row) => ({ date: row.accepted_at, id: row.vouch_id }))
  if (records.some((row) => isSameMemberId(row.user_id, id))) throw new NetworkIntegrityError()
  return { ...result, items: result.items.map(member) }
}

export async function getVoucherMember(id: string) {
  const records = rows(
    await supabase().rpc('get_voucher_members', { p_member_id: validateId(id), p_limit: 1 }),
  )
  if (records.length > 1 || (records[0] && isSameMemberId(records[0].user_id, id))) {
    throw new NetworkIntegrityError()
  }
  return records.length ? member(records[0]) : null
}

export interface MemberReview {
  id: string
  authorId: string
  authorName: string
  authorFirstName: string
  authorInitials: string
  authorAvatar: string | null
  context: string
  body: string
  createdAt: string
}

export async function getMemberReviews(id: string): Promise<MemberReview[]> {
  const records = rows(
    await supabase().rpc('get_member_reviews', { p_member_id: validateId(id) }),
  )
  return records.map((row) => ({
    id: row.id,
    authorId: row.author_id,
    authorFirstName: row.author_first_name,
    authorName: formatName(row.author_first_name, row.author_last_name),
    authorInitials: formatInitials(row.author_first_name, row.author_last_name),
    authorAvatar: row.author_avatar_url,
    context: row.context,
    body: row.body,
    createdAt: row.created_at,
  }))
}

export interface VouchPathNode {
  stepIndex: number
  id: string
  firstName: string
  name: string
  initials: string
  avatar: string | null
  flag: string | null
  edgeDirection: 'vouched_for_prev' | 'prev_vouched_for' | null
}

export async function getVouchPath(viewerId: string, targetId: string): Promise<VouchPathNode[]> {
  const records = rows(
    await supabase().rpc('get_vouch_path', {
      p_viewer_id: validateId(viewerId),
      p_target_id: validateId(targetId),
    }),
  )
  const sorted = records
    .map((row) => {
      const { flag } = toFlag(row.country_code)
      return {
        stepIndex: row.step_index,
        id: row.user_id,
        firstName: row.first_name,
        name: formatName(row.first_name, row.last_name),
        initials: formatInitials(row.first_name, row.last_name),
        avatar: row.avatar_url,
        flag,
        edgeDirection: row.edge_direction,
      }
    })
    .sort((a, b) => a.stepIndex - b.stepIndex)

  // In Kiki's invitation tree (no self-vouches, at most one voucher per member),
  // a simple path has unique members and can only go up (vouched_for_prev) to the LCA
  // and then down (prev_vouched_for) — never down then back up.
  const seen = new Set<string>()
  let descended = false
  for (const node of sorted) {
    const key = node.id.toLowerCase()
    if (seen.has(key)) throw new NetworkIntegrityError()
    seen.add(key)
    if (node.edgeDirection === 'prev_vouched_for') {
      descended = true
    } else if (descended && node.edgeDirection === 'vouched_for_prev') {
      throw new NetworkIntegrityError()
    }
  }

  return sorted
}
