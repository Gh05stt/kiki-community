import {
  Briefcase,
  Cake,
  Calendar,
  ChevronLeft,
  Flag,
  Home,
  MessageCircle,
  User,
} from 'lucide-react'
import { Link } from 'react-router'
import { Avatar } from '../components/Avatar'
import { CommunityNav } from '../components/CommunityNav'
import { MemberReviewsSection } from '../components/MemberReviewsSection'
import { MemberRoomCard } from '../components/MemberRoomCard'
import { RequestError } from '../components/RequestError'
import { VouchChain } from '../components/VouchChain'
import { formatMemberSince, memberPath } from '../lib/community'
import { DEMO_USER_ID } from '../lib/config'
import { useMemberProfilePage } from '../lib/useMemberProfilePage'

export function MemberProfilePage({ forcedMemberId }: { forcedMemberId?: string } = {}) {
  const {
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
  } = useMemberProfilePage(forcedMemberId)

  const member = isValidId ? profile.data : null
  const voucherMember = voucher.data
  const since = member ? formatMemberSince(member.createdAt) : null

  const infoItems = member
    ? [
        member.age ? { id: 'age', icon: Cake, label: `${member.age} years old` } : null,
        member.gender ? { id: 'gender', icon: User, label: member.gender } : null,
        member.nationality ? { id: 'nationality', icon: Flag, label: member.nationality } : null,
        member.hometown ? { id: 'hometown', icon: Home, label: member.hometown } : null,
        member.occupation ? { id: 'occupation', icon: Briefcase, label: member.occupation } : null,
        member.languages ? { id: 'languages', icon: MessageCircle, label: member.languages } : null,
      ].filter((item): item is { id: string; icon: typeof Cake; label: string } => Boolean(item))
    : []

  return (
    <>
      <main className="mx-auto max-w-[1040px] px-5 pt-5 pb-36 sm:px-10 sm:pt-8 sm:pb-44">
        <header className="mb-6 flex items-center justify-between">
          {isOwnProfile ? (
            <span className="text-2xl font-extrabold tracking-[-0.035em] text-ink">Profile</span>
          ) : (
            <button
              type="button"
              aria-label="Back"
              onClick={goBack}
              className="grid size-10 place-items-center rounded-full text-ink transition-colors hover:bg-black/5"
            >
              <ChevronLeft size={22} />
            </button>
          )}
        </header>

        {isValidId && profile.isPending && (
          <div role="status" className="space-y-8" aria-label="Loading member profile">
            <h1 className="sr-only">{isOwnProfile ? 'Your profile' : 'Member profile'}</h1>
            <div className="flex flex-col gap-7 sm:flex-row">
              <div className="aspect-[4/5] w-56 shrink-0 rounded-[26px] bg-stone-100 motion-safe:animate-pulse sm:w-[248px]" />
              <div className="flex-1 space-y-4 pt-2">
                <div className="h-7 w-40 rounded-full bg-stone-100 motion-safe:animate-pulse" />
                <div className="h-10 w-56 rounded-xl bg-stone-100 motion-safe:animate-pulse" />
                <div className="h-20 w-full max-w-lg rounded-xl bg-stone-100 motion-safe:animate-pulse" />
              </div>
            </div>
          </div>
        )}

        {isValidId && profile.isError && (
          <>
            <h1 className="sr-only">{isOwnProfile ? 'Your profile' : 'Member profile'}</h1>
            <RequestError error={profile.error} retry={profile.refetch} />
          </>
        )}
        {member === null && (
          <div className="py-12 text-center">
            <h1 className="text-xl font-bold tracking-tight text-ink">Member not found</h1>
            <p className="mt-2 text-muted">This member couldn’t be found.</p>
            <Link
              to="/demo"
              className="mt-4 inline-flex min-h-11 items-center rounded-full bg-wine-dark px-5 text-sm font-semibold text-white transition-colors hover:bg-wine"
            >
              Back to Community
            </Link>
          </div>
        )}

        {member && (
          <>
            <section className="flex flex-col gap-7 sm:flex-row sm:items-start sm:gap-9">
              <div className="relative aspect-[4/5] w-56 shrink-0 overflow-hidden rounded-[26px] sm:w-[248px]">
                <Avatar member={member} className="size-full text-6xl" />
                {member.flag && (
                  <span
                    aria-hidden
                    className="absolute right-3 bottom-3 grid h-[30px] w-[36px] place-items-center rounded-lg bg-white shadow-sm"
                  >
                    {member.flag}
                  </span>
                )}
              </div>

              <div className="min-w-0 flex-1 pt-1">
                {degreeLabel && (
                  <span className="inline-flex rounded-full bg-wine-soft px-3.5 py-1.5 text-xs font-semibold text-wine">
                    {degreeLabel}
                  </span>
                )}
                <h1 className="mt-3 text-4xl leading-tight font-extrabold tracking-[-0.04em] sm:text-[42px]">
                  {member.name}
                </h1>
                {member.area && (
                  <p className="mt-1 text-sm font-semibold text-muted">
                    {member.hostsRoom ? `Hosts a room in ${member.area}` : `Lives in ${member.area}`}
                  </p>
                )}
                {member.bio && (
                  <p className="mt-4 max-w-[540px] text-[15px] leading-6 text-ink/90">
                    {member.bio}
                  </p>
                )}

                <div className="mt-5 flex flex-wrap gap-2.5">
                  {voucherMember &&
                    (voucherMember.id === DEMO_USER_ID ? (
                      <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-ink">
                        <Avatar member={voucherMember} className="size-5 rounded-full text-[9px]" />
                        Vouched by <strong>You</strong>
                      </span>
                    ) : (
                      <Link
                        to={memberPath(voucherMember.id)}
                        className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-ink transition-colors hover:bg-[#eaeaea]"
                      >
                        <Avatar member={voucherMember} className="size-5 rounded-full text-[9px]" />
                        Vouched by <strong>{voucherMember.firstName}</strong>
                      </Link>
                    ))}
                  {voucherMember === null && (
                    <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-ink">
                      Founding Kiki member
                    </span>
                  )}
                  {voucher.isError && <RequestError error={voucher.error} retry={voucher.refetch} />}
                  {since && (
                    <span className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-ink">
                      <Calendar size={15} className="text-muted" />
                      Member since {since}
                    </span>
                  )}
                </div>
              </div>
            </section>

            <div className="mt-10 grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_316px]">
              <div className="space-y-10">
                {!isOwnProfile &&
                  (vouchPath.isError ? (
                    <RequestError error={vouchPath.error} retry={vouchPath.refetch} />
                  ) : (
                    <VouchChain
                      targetName={member.firstName}
                      targetId={member.id}
                      path={path}
                      isPending={vouchPath.isPending}
                    />
                  ))}

                {infoItems.length > 0 && (
                  <section>
                    <h2 className="text-lg font-bold tracking-tight">Personal info</h2>
                    <div className="mt-3.5 flex flex-wrap gap-2.5">
                      {infoItems.map(({ id, icon: Icon, label }) => (
                        <span
                          key={id}
                          className="inline-flex items-center gap-2 rounded-full bg-surface px-3.5 py-2 text-sm font-medium text-ink"
                        >
                          <Icon size={15} className="text-muted" />
                          {label}
                        </span>
                      ))}
                    </div>
                  </section>
                )}

                {reviews.isError ? (
                  <RequestError error={reviews.error} retry={reviews.refetch} />
                ) : (
                  <MemberReviewsSection
                    firstName={member.firstName}
                    isOwnProfile={isOwnProfile}
                    isPending={reviews.isPending}
                    reviews={reviews.data ?? []}
                    directConnectionIds={directConnectionIds}
                  />
                )}
              </div>

              <MemberRoomCard member={member} isOwnProfile={isOwnProfile} />
            </div>
          </>
        )}
      </main>
      <CommunityNav viewer={viewer.data} />
    </>
  )
}
