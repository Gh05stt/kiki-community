import { Plus } from 'lucide-react'
import { Link } from 'react-router'
import { memberPath, type Member } from '../lib/community'
import { Avatar } from './Avatar'

interface MemberCardProps {
  member: Member
  subtitle?: string
}

export function NetworkCard({ member, subtitle }: MemberCardProps) {
  return (
    <Link to={memberPath(member.id)} className="group block min-w-0 text-left">
      <span className="relative block aspect-square overflow-hidden rounded-2xl sm:rounded-3xl">
        <Avatar
          member={member}
          className="size-full text-5xl motion-safe:transition-transform motion-safe:group-hover:scale-105 sm:text-7xl"
        />
        {member.flag && (
          <span
            aria-hidden
            className="absolute right-2.5 bottom-2.5 grid h-[31px] w-[35px] place-items-center rounded-lg bg-white"
          >
            {member.flag}
          </span>
        )}
      </span>
      <span className="block">
        <span className="mt-2.5 block text-lg leading-6 font-bold tracking-tight sm:text-[21px]">
          {member.name}
        </span>
        {member.location && <span className="block text-sm text-muted">{member.location}</span>}
        {subtitle && <span className="mt-0.5 block text-xs text-muted">{subtitle}</span>}
      </span>
    </Link>
  )
}

export function InviteCard({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      className="group min-w-0 text-left max-md:col-span-full"
      onClick={onClick}
    >
      <span className="flex h-28 flex-col items-center justify-center gap-2.5 rounded-3xl border-2 border-dashed border-[#d8dbdb] transition-colors group-hover:border-wine group-hover:bg-rose-50/40 md:aspect-square md:h-auto">
        <span className="grid size-12 place-items-center rounded-full bg-[#f3efef] text-ink transition-colors group-hover:bg-wine group-hover:text-white">
          <Plus size={22} />
        </span>
        <span className="text-base font-bold tracking-tight">Invite a friend</span>
      </span>
    </button>
  )
}
