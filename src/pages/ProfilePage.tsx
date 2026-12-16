import { DEMO_USER_ID } from '../lib/config'
import { MemberProfilePage } from './MemberProfilePage'

export function ProfilePage() {
  return <MemberProfilePage forcedMemberId={DEMO_USER_ID} />
}
