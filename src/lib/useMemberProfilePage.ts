import { useEffect, useMemo } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { isSameMemberId, isValidUuid } from './community'
import { DEMO_USER_ID } from './config'
import {
  useDirectConnections,
  useMemberProfile,
  useMemberReviews,
  useVoucherMember,
  useVouchPath,
} from './useNetwork'

function ordinal(n: number) {
  const mod100 = n % 100
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`
  const mod10 = n % 10
  if (mod10 === 1) return `${n}st`
  if (mod10 === 2) return `${n}nd`
  if (mod10 === 3) return `${n}rd`
  return `${n}th`
}

export function useMemberProfilePage(forcedMemberId?: string) {
  const params = useParams()
  const memberId = forcedMemberId ?? params.memberId ?? ''
  const isValidId = isValidUuid(memberId)
  const isOwnProfile = isSameMemberId(memberId, DEMO_USER_ID)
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
    if (path[1].edgeDirection === 'vouched_for_prev') {
      degreeLabel = '1st degree · Vouched for you'
    } else if (path[1].edgeDirection === 'prev_vouched_for') {
      degreeLabel = '1st degree · You vouched for'
    } else {
      degreeLabel = '1st degree'
    }
  } else if (!isOwnProfile && steps >= 2 && bridge) {
    degreeLabel = `${ordinal(steps)} degree, through ${bridge.firstName}`
  }

  function goBack() {
    if (location.key !== 'default') void navigate(-1)
    else void navigate('/demo')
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
    goBack,
  }
}
