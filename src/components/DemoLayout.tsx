import { Outlet } from 'react-router'
import { DEMO_USER_ID } from '../lib/config'
import { useMemberProfile } from '../lib/useNetwork'
import { CommunityNav } from './CommunityNav'

export function DemoLayout() {
  const viewer = useMemberProfile(DEMO_USER_ID)

  return (
    <>
      <Outlet />
      <CommunityNav viewer={viewer.data} />
    </>
  )
}
