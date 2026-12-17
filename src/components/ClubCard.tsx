import { Copy } from 'lucide-react'
import { formatMemberSince, type Member } from '../lib/community'
import { DEMO_CLUB } from '../lib/config'
import { Avatar } from './Avatar'

interface Props {
  viewer: Member & { createdAt: string }
  onHelp: () => void
  onCopy: () => void
}

export function ClubCard({ viewer, onHelp, onCopy }: Props) {
  const since = formatMemberSince(viewer.createdAt)

  return (
    <section className="relative w-full rounded-[28px] bg-linear-to-br from-wine-deep to-[#7c2636] p-5 text-white shadow-[0_13px_34px_#5013283b] sm:p-[29px]">
      <div className="flex items-center gap-4">
        <Avatar member={viewer} className="size-[52px] rounded-full ring-2 ring-white/35" />
        <div>
          <h2 className="text-[21px] leading-6 font-extrabold tracking-tight">Kiki Club</h2>
          {since && <p className="text-sm font-semibold text-white/85">Member since {since}</p>}
        </div>
      </div>
      <button
        type="button"
        onClick={onHelp}
        className="mt-4 text-sm font-bold underline underline-offset-4 hover:text-white/80 sm:absolute sm:top-7 sm:right-[29px] sm:mt-0"
      >
        How does this work?
      </button>
      <div className="mt-6 flex flex-wrap items-end justify-between gap-5 sm:mt-[30px]">
        <div>
          <p className="text-sm font-semibold text-white/85">Your invite code</p>
          <p className="text-[58px] leading-[1.1] font-extrabold tracking-tight select-all">
            {DEMO_CLUB.code}
          </p>
          <p className="mt-3.5 flex items-center gap-2.5 text-sm leading-5 font-semibold sm:text-[15px]">
            <span className="flex gap-1.5" aria-hidden>
              {Array.from({ length: DEMO_CLUB.spots }, (_, i) => (
                <span key={i} className="size-2.5 rounded-full bg-white" />
              ))}
            </span>
            {DEMO_CLUB.spots} invites left
          </p>
        </div>
        <button
          type="button"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-4 text-base font-bold text-ink transition-colors hover:bg-white/90 sm:px-5 sm:text-[17px]"
          onClick={onCopy}
        >
          <Copy size={18} /> Copy
        </button>
      </div>
    </section>
  )
}
