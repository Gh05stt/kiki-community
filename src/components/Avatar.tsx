import type { Member } from '../lib/community'

const colors = [
  'bg-wine-soft text-wine',
  'bg-[#dbece8] text-ink',
  'bg-[#f4e9da] text-[#704329]',
  'bg-[#e4e9f4] text-[#33476d]',
]

export function Avatar({
  member,
  className,
}: {
  member: Pick<Member, 'initials' | 'avatar'>
  className: string
}) {
  const color = colors[(member.initials.charCodeAt(0) || 0) % colors.length]
  return (
    <span
      aria-hidden
      className={`relative grid shrink-0 place-items-center overflow-hidden font-bold ${color} ${className}`}
    >
      {member.initials}
      {member.avatar && (
        <img
          key={member.avatar}
          src={member.avatar}
          alt=""
          onError={(e) => {
            e.currentTarget.hidden = true
          }}
          className="absolute inset-0 size-full object-cover"
        />
      )}
    </span>
  )
}
