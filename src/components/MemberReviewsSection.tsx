import { Link } from 'react-router'
import { isSameMemberId, memberPath, type MemberReview } from '../lib/community'
import { DEMO_USER_ID } from '../lib/config'
import { Avatar } from './Avatar'

interface Props {
  firstName: string
  isOwnProfile?: boolean
  isPending?: boolean
  reviews: MemberReview[]
  directConnectionIds: Set<string>
}

export function MemberReviewsSection({
  firstName,
  isOwnProfile = false,
  isPending = false,
  reviews,
  directConnectionIds,
}: Props) {
  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight">
        What people say about {isOwnProfile ? 'you' : firstName}
      </h2>
      {isPending ? (
        <div
          role="status"
          aria-label="Loading reviews"
          className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2"
        >
          {[0, 1].map((i) => (
            <div key={i} className="h-32 rounded-2xl bg-stone-100 motion-safe:animate-pulse" />
          ))}
        </div>
      ) : !reviews.length ? (
        <p className="mt-3 text-sm text-muted">No reviews yet.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {reviews.map((review) => {
            const isViewer = isSameMemberId(review.authorId, DEMO_USER_ID)
            const isDirectFriend = directConnectionIds.has(review.authorId.toLowerCase())
            const header = (
              <div className="flex items-center gap-3">
                <Avatar
                  member={{ initials: review.authorInitials, avatar: review.authorAvatar }}
                  className="size-10 rounded-full text-xs"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-bold text-ink">
                      {isViewer ? 'You' : review.authorFirstName}
                    </span>
                    {isDirectFriend && (
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold text-muted">
                        You know
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-muted">{review.context}</p>
                </div>
              </div>
            )

            return (
              <article
                key={review.id}
                className="rounded-2xl border border-black/10 bg-white p-5"
              >
                {isViewer ? (
                  header
                ) : (
                  <Link
                    to={memberPath(review.authorId)}
                    className="block w-full text-left transition-opacity hover:opacity-80"
                  >
                    {header}
                  </Link>
                )}
                <p className="mt-3.5 text-sm leading-6 text-ink/90">{review.body}</p>
              </article>
            )
          })}
        </div>
      )}
    </section>
  )
}
