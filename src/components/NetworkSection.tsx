import { NetworkIntegrityError } from '../lib/community'
import type { useMyNetwork } from '../lib/useNetwork'
import { InviteCard, NetworkCard } from './NetworkCard'

const sectionHeadingClass =
  'mb-0.5 text-2xl leading-[34px] font-bold tracking-[-0.035em] sm:text-[28px]'
const membersGridClass = 'grid grid-cols-2 items-start gap-x-3 gap-y-7 sm:gap-x-5 md:grid-cols-3'
const loadMoreButtonClass =
  'mx-auto mt-5 flex min-h-12 w-fit items-center justify-center gap-2 rounded-full bg-[#641e2e] px-4 font-semibold text-white transition-colors hover:bg-wine disabled:opacity-60 sm:px-5'

export function RequestError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <p role="alert" className="py-2 text-sm">
      {error instanceof NetworkIntegrityError
        ? 'These invitation records are inconsistent.'
        : 'Couldn’t load this information.'}{' '}
      <button
        type="button"
        className="font-bold text-wine underline underline-offset-2 hover:text-[#641e2e]"
        onClick={retry}
      >
        Retry
      </button>
    </p>
  )
}

export function MyNetworkSection({
  network,
  onOpen,
  onInvite,
}: {
  network: ReturnType<typeof useMyNetwork>
  onOpen: (id: string) => void
  onInvite: () => void
}) {
  const { voucher, members, query, extended } = network

  return (
    <>
      <section className="mt-12 sm:mt-[52px]">
        <h2 className={sectionHeadingClass}>My Kiki network</h2>
        {voucher.isError && <RequestError error={voucher.error} retry={voucher.refetch} />}
        <div className={`${membersGridClass} mt-5`}>
          {voucher.isPending && (
            <div
              role="status"
              aria-label="Loading voucher"
              className="aspect-square rounded-3xl bg-stone-100 motion-safe:animate-pulse"
            />
          )}
          {voucher.data && (
            <NetworkCard member={voucher.data} onOpen={onOpen} subtitle="Vouched for you" />
          )}
          {query.isPending &&
            [0, 1].map((i) => (
              <div
                key={i}
                role="status"
                aria-label="Loading network connections"
                className="aspect-square rounded-3xl bg-stone-100 motion-safe:animate-pulse"
              />
            ))}
          {members.map((member) => (
            <NetworkCard
              key={member.id}
              member={member}
              onOpen={onOpen}
              subtitle="You vouched for them"
            />
          ))}
          <InviteCard onClick={onInvite} />
        </div>
        {query.data && !members.length && !voucher.data && (
          <p className="mt-4 text-sm text-muted">No visible connections yet.</p>
        )}
        {query.isError && (
          <RequestError
            error={query.error}
            retry={() =>
              query.isFetchNextPageError
                ? query.fetchNextPage({ cancelRefetch: false })
                : query.refetch()
            }
          />
        )}
        {query.hasNextPage && !query.isFetchNextPageError && (
          <button
            type="button"
            className={loadMoreButtonClass}
            disabled={query.isFetching}
            onClick={() => query.fetchNextPage({ cancelRefetch: false })}
          >
            {query.isFetchingNextPage ? 'Loading…' : 'Load more'}
          </button>
        )}
      </section>

      <section className="mt-[52px]">
        <h2 className={sectionHeadingClass}>People your friends have vouched for</h2>
        <div className={`${membersGridClass} mt-5`} id="network">
          {extended.isPending &&
            !extended.items.length &&
            [0, 1, 2].map((i) => (
              <div
                key={i}
                role="status"
                aria-label="Loading extended network"
                className="aspect-square rounded-3xl bg-stone-100 motion-safe:animate-pulse"
              />
            ))}
          {extended.items.map(({ member, vouchedBy }) => (
            <NetworkCard
              key={member.id}
              member={member}
              onOpen={onOpen}
              subtitle={`Vouched for by ${vouchedBy.join(' & ')}`}
            />
          ))}
        </div>
        {extended.isError && extended.error && (
          <RequestError error={extended.error} retry={extended.refetch} />
        )}
        {!extended.isPending && !extended.isError && !extended.items.length && (
          <p className="mt-4 text-sm text-muted">No one in your extended network yet.</p>
        )}
      </section>
    </>
  )
}
