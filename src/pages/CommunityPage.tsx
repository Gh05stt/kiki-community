import { Clock } from 'lucide-react'
import { ClubCard } from '../components/ClubCard'
import { InfoDialog } from '../components/CommunityDialog'
import { KikiLoader } from '../components/KikiLoader'
import { MyNetworkSection } from '../components/NetworkSection'
import { RequestError } from '../components/RequestError'
import { DEMO_CLUB } from '../lib/config'
import { useCommunityPage } from '../lib/useCommunityPage'
import { usePageIntro } from '../lib/usePageIntro'

export function CommunityPage() {
  const {
    viewer,
    network,
    panel,
    setPanel,
    codeCopyStatus,
    linkCopyStatus,
    inviteUrl,
    copyCode,
    copyLink,
  } = useCommunityPage()
  const avatarUrls = [
    viewer.data?.avatar,
    network.voucher.data?.avatar,
    ...network.members.map((member) => member.avatar),
  ].filter((url): url is string => Boolean(url))

  const { visible, ready, dismiss } = usePageIntro('community', {
    dataReady: !viewer.isPending && network.isReady,
    images: avatarUrls,
  })

  return (
    <>
      {visible && <KikiLoader ready={ready} onDone={dismiss} />}
      <div inert={visible}>
        <main className="mx-auto max-w-[1230px] px-5 pt-7 pb-32 sm:px-12 sm:pt-12 sm:pb-44">
          <header className="mb-7 flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-4xl leading-[48px] font-extrabold tracking-[-0.045em] sm:text-[42px]">
              Community
            </h1>
            <span className="flex items-center gap-2 rounded-full bg-[#f3efef] px-4 py-2.5 text-xs font-bold sm:text-sm">
              <Clock size={16} /> {DEMO_CLUB.waiting.toLocaleString('en-GB')} people are waiting to
              get in!
            </span>
          </header>
          {viewer.isPending && (
            <div
              role="status"
              className="h-64 rounded-[28px] bg-stone-100 motion-safe:animate-pulse"
              aria-label="Loading your network"
            />
          )}
          {viewer.isError && <RequestError error={viewer.error} retry={viewer.refetch} />}
          {viewer.data === null && <p>The demo account couldn’t be found.</p>}
          {viewer.data && (
            <ClubCard
              viewer={viewer.data}
              onHelp={() => setPanel('How it works')}
              onCopy={copyCode}
            />
          )}
          <MyNetworkSection
            network={network}
            onInvite={() => setPanel('Invite a friend')}
          />
          <aside className="mt-[52px] flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-ink p-[18px] pl-6 text-white">
            <div>
              <h2 className="text-[17px] font-extrabold tracking-tight">
                Kiki is better in the app
              </h2>
              <p className="text-sm font-medium text-white/85">
                Get an alert the moment a friend vouches or a host in your network opens dates.
              </p>
            </div>
            <a
              href="https://apps.apple.com/gb/app/id6760791783"
              target="_blank"
              rel="noreferrer"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-white px-4 font-bold text-ink transition-colors hover:bg-white/90 sm:px-5"
            >
              <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M17 1c.2 2.5-1.9 5.2-4.6 5.1C12.2 3.7 14.4 1.3 17 1ZM21 16.8c-.6 2-2.7 6.2-5 6.2-1.4 0-2.1-1-4-1s-2.7 1-4 1C5.3 23 2 16.9 2 12.6 2 9 4.5 6.3 7.8 6.3c1.6 0 3.1 1 4.1 1s2.8-1.2 4.8-1.1c2 .1 3.5 1 4.4 2.3-3.9 2.2-3.5 6.6-.1 8.3Z" />
              </svg>
              App Store
            </a>
          </aside>
        </main>
      </div>
      {!visible && panel && (
        <InfoDialog
          panel={panel}
          onClose={() => setPanel(null)}
          inviteUrl={inviteUrl}
          onCopyLink={copyLink}
          codeCopyStatus={codeCopyStatus}
          linkCopyStatus={linkCopyStatus}
        />
      )}
    </>
  )
}
