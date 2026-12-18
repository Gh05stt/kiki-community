import { Link } from 'react-router'
import { CommunityNav } from '../components/CommunityNav'
import { DEMO_USER_ID } from '../lib/config'
import { useMemberProfile } from '../lib/useNetwork'

export function NotFoundPage() {
  const viewer = useMemberProfile(DEMO_USER_ID)

  return (
    <>
      <main className="mx-auto flex min-h-[70dvh] max-w-[640px] flex-col items-center justify-center px-5 pb-32 text-center">
        <p className="text-sm font-semibold text-wine">404</p>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">Page not found</h1>
        <p className="mt-2 text-sm text-muted">
          The page you’re looking for doesn’t exist or may have moved.
        </p>
        <Link
          to="/demo"
          className="mt-6 inline-flex min-h-12 items-center rounded-full bg-wine-dark px-6 text-sm font-semibold text-white transition-colors hover:bg-wine"
        >
          Back to Community
        </Link>
      </main>
      <CommunityNav viewer={viewer.data} />
    </>
  )
}
