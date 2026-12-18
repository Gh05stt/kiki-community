import { Bell, Calendar, Search, Users } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { isSameMemberId, type Member } from '../lib/community'
import { DEMO_USER_ID } from '../lib/config'
import { Avatar } from './Avatar'

const items = [
  { label: 'Community', icon: Users, to: '/demo' },
  { label: 'Explore', icon: Search, to: null },
  { label: 'Trips', icon: Calendar, to: null },
  { label: 'Notifications', icon: Bell, to: null },
  { label: 'Profile', icon: null, to: '/demo/profile' },
] as const

function decodeSegment(value: string) {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

export function CommunityNav({ viewer }: { viewer?: Member | null }) {
  const { pathname } = useLocation()
  const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const memberRouteId = normalizedPath.startsWith('/demo/members/')
    ? decodeSegment(normalizedPath.slice('/demo/members/'.length))
    : null
  const isOwnMemberRoute = memberRouteId !== null && isSameMemberId(memberRouteId, DEMO_USER_ID)
  const baseClass =
    'flex h-[60px] flex-col items-center justify-center gap-1 rounded-full text-[clamp(8px,2.6vw,11px)] font-semibold sm:text-[11px]'
  const linkClass = `${baseClass} hover:bg-black/5 motion-safe:transition motion-safe:duration-200 motion-safe:hover:-translate-y-0.5 aria-[current]:bg-[#e9e9e9] aria-[current]:text-wine`
  const disabledClass = `${baseClass} cursor-default opacity-45`

  return (
    <nav
      aria-label="Main"
      className="fixed bottom-[max(16px,env(safe-area-inset-bottom))] left-1/2 z-10 grid w-[calc(100%-16px)] max-w-[464px] -translate-x-1/2 grid-cols-5 gap-1 rounded-full bg-white p-1.5 shadow-[0_3px_8px_#0d201c14,0_10px_38px_#0d201c18] sm:bottom-10 sm:p-2"
    >
      {items.map(({ label, icon: Icon, to }) => {
        const active =
          to === '/demo/profile'
            ? normalizedPath === '/demo/profile' || isOwnMemberRoute
            : to === '/demo'
              ? normalizedPath === '/demo' || (memberRouteId !== null && !isOwnMemberRoute)
              : false

        const content = (
          <>
            {Icon ? (
              <Icon size={24} strokeWidth={1.8} />
            ) : viewer ? (
              <Avatar member={viewer} className="size-6 rounded-full text-[10px]" />
            ) : (
              <span className="size-6 rounded-full bg-stone-100" />
            )}
            {label}
          </>
        )

        if (to) {
          return (
            <Link
              key={label}
              to={to}
              aria-current={active ? 'page' : undefined}
              className={linkClass}
            >
              {content}
            </Link>
          )
        }

        return (
          <button key={label} type="button" disabled title="Coming soon" className={disabledClass}>
            {content}
            <span className="sr-only"> (Coming soon)</span>
          </button>
        )
      })}
    </nav>
  )
}
