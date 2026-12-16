import { useEffect, useMemo } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { isValidUuid } from './community'
import { DEMO_USER_ID } from './config'
import {
  useDirectConnections,
  useMemberProfile,
  useMemberReviews,
  useVoucherMember,
  useVouchPath,
} from './useNetwork'

function ordinal(n: number) {
  if (n === 1) return '1st'
  if (n === 2) return '2nd'
  if (n === 3) return '3rd'
  return `${n}th`
}

export function useMemberProfilePage(forcedMemberId?: string) {
  const params = useParams()
  const memberId = forcedMemberId ?? params.memberId ?? ''
  const isValidId = isValidUuid(memberId)
  const isOwnProfile = memberId === DEMO_USER_ID
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    window.scrollTo?.({ top: 0 })
  }, [memberId])

  const viewer = useMemberProfile(DEMO_USER_ID)
  const profile = useMemberProfile(memberId)
  const voucher = useVoucherMember(memberId)
  const reviews = useMemberReviews(memberId)
  const vouchPath = useVouchPath(DEMO_USER_ID, memberId, !isOwnProfile)
  const { directConnections } = useDirectConnections(DEMO_USER_ID)

  const directConnectionIds = useMemo(
    () => new Set(directConnections.map((m) => m.id)),
    [directConnections],
  )

  const path = isOwnProfile ? [] : (vouchPath.data ?? [])
  const steps = Math.max(0, path.length - 1)
  const bridge = steps >= 2 ? path[1] : null

  let degreeLabel: string | null = isOwnProfile ? 'Your profile' : null
  if (!isOwnProfile && steps === 1 && path[1]) {
    degreeLabel =
      path[1].edgeDirection === 'vouched_for_prev'
        ? '1st degree · Vouched for you'
        : '1st degree · You vouched for'
  } else if (!isOwnProfile && steps >= 2 && bridge) {
    degreeLabel = `${ordinal(steps)} degree, through ${bridge.firstName}`
  }

  function openMember(id: string) {
    if (id === memberId) return
    if (id === DEMO_USER_ID) {
      void navigate('/profile')
      return
    }
    void navigate(`/members/${encodeURIComponent(id)}`)
  }

  function goBack() {
    if (location.key !== 'default') void navigate(-1)
    else void navigate('/')
  }

  return {
    isValidId,
    isOwnProfile,
    viewer,
    profile,
    voucher,
    reviews,
    vouchPath,
    path,
    degreeLabel,
    directConnectionIds,
    openMember,
    goBack,
  }
}
