import type { MemberProfile } from '../lib/community'

interface Props {
  member: MemberProfile
  isOwnProfile?: boolean
}

export function MemberRoomCard({ member, isOwnProfile = false }: Props) {
  if (!member.roomPricePerNight || !member.roomImageUrl) return null
  const city = member.city ?? 'London'
  const area = member.neighborhood ? `${member.neighborhood}, ${city}` : city

  return (
    <aside className="rounded-3xl border border-black/6 bg-white p-5 shadow-[0_8px_32px_rgba(13,33,29,0.08)] lg:sticky lg:top-8">
      <div className="aspect-[16/10] w-full overflow-hidden rounded-2xl bg-stone-100">
        <img
          src={member.roomImageUrl}
          alt={`${isOwnProfile ? 'Your' : `${member.firstName}’s`} room in ${area}`}
          onError={(e) => {
            e.currentTarget.hidden = true
          }}
          className="size-full object-cover"
        />
      </div>
      <div className="mt-4 flex items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">
            {isOwnProfile ? 'Your room' : `${member.firstName}’s room`}{' '}
            {member.flag && <span aria-hidden>{member.flag}</span>}
          </h2>
          <p className="text-xs font-medium text-muted">{area}</p>
        </div>
        <div className="text-right leading-tight">
          <p className="text-base font-extrabold text-ink">£{member.roomPricePerNight}</p>
          <p className="text-xs text-muted">per night</p>
        </div>
      </div>
      <button
        type="button"
        disabled
        title="Available in the Kiki app"
        className="mt-5 h-12 w-full rounded-full bg-[#5c2031] text-sm font-bold text-white transition-colors disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isOwnProfile ? 'Manage listing' : 'Request to book'}
      </button>
      <p className="mt-2 text-center text-xs text-muted">Available in the Kiki iOS app</p>
    </aside>
  )
}
