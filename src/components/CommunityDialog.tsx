import { Check, Copy, X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { DEMO_CLUB } from '../lib/config'
import type { CopyStatus, InfoPanel } from '../lib/useCommunityPage'
import { InviteHelp } from './InviteHelp'

interface InfoDialogProps {
  panel: InfoPanel
  onClose: () => void
  inviteUrl: string
  onCopyLink: () => void
  codeCopyStatus: CopyStatus
  linkCopyStatus: CopyStatus
}

export function InfoDialog({
  panel,
  onClose,
  inviteUrl,
  onCopyLink,
  codeCopyStatus,
  linkCopyStatus,
}: InfoDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  const copiedPanel = panel === 'Invite code copied'
  const help = panel === 'How it works'
  const title = help ? 'How do invite codes work?' : panel
  const linkCopied = linkCopyStatus === 'copied'

  useEffect(() => {
    const node = dialogRef.current
    if (!node) return
    const previousFocus =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    if (!node.open) node.showModal()
    return () => {
      if (node.open) node.close()
      if (previousFocus?.isConnected) previousFocus.focus()
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      aria-labelledby={titleId}
      className="m-auto max-h-[85dvh] w-[min(560px,92vw)] rounded-[32px] bg-white text-ink backdrop:bg-ink/40"
    >
      <div className="space-y-4 px-4 pt-4 pb-6">
        <div className="flex items-center justify-between gap-2">
          {!copiedPanel && (
            <h2 id={titleId} className="text-xl font-bold">
              {title}
            </h2>
          )}
          <button
            type="button"
            aria-label="Close"
            className="ml-auto grid size-11 shrink-0 place-items-center rounded-full bg-[#f5f5f5] hover:bg-black/10"
            onClick={onClose}
          >
            <X size={20} />
          </button>
        </div>
        {help && <InviteHelp />}
        {copiedPanel && (
          <div className="space-y-3 pt-4 text-center">
            {codeCopyStatus === 'copied' ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-wine-soft px-3 py-1 text-xs font-semibold text-wine">
                <Check size={14} />
                Invite code copied
              </span>
            ) : (
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-ink">
                  Copy your invite code manually
                </span>
                <input
                  aria-label="Invite code"
                  readOnly
                  value={DEMO_CLUB.code}
                  onFocus={(event) => event.target.select()}
                  className="mx-auto block w-40 rounded-xl bg-stone-100 p-2.5 text-center font-bold tracking-wider"
                />
              </div>
            )}
            <h2 id={titleId} className="text-xl leading-6 font-bold">
              Remember, Kiki’s invite-only
            </h2>
            <p className="leading-5 text-muted">
              You’re vouching for whoever you let in. Would you trust them?
            </p>
          </div>
        )}
        {(help || copiedPanel) && (
          <button
            type="button"
            className="mt-5 h-14 w-full rounded-full bg-wine-dark font-semibold text-white hover:bg-wine"
            onClick={onClose}
          >
            Got it
          </button>
        )}
        {panel === 'Invite a friend' && (
          <>
            <p>
              Sharing your code means you’re vouching for the person who uses it. Send it to someone
              you trust.
            </p>
            <input
              aria-label="Invite link"
              readOnly
              value={inviteUrl}
              onFocus={(event) => event.target.select()}
              className="w-full rounded-xl bg-stone-100 p-3"
            />
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-copied={linkCopied || undefined}
                className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-full px-4 font-semibold text-white transition-all duration-200 active:scale-95 sm:px-5 ${
                  linkCopied ? 'scale-[1.03] bg-wine' : 'bg-wine-dark hover:bg-wine'
                }`}
                onClick={onCopyLink}
              >
                <span className="relative flex size-[18px] items-center justify-center">
                  <Copy
                    size={18}
                    className={`absolute transition-all duration-200 ${
                      linkCopied ? 'scale-50 opacity-0' : 'scale-100 opacity-100'
                    }`}
                  />
                  <Check
                    size={18}
                    className={`absolute transition-all duration-200 ${
                      linkCopied ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
                    }`}
                  />
                </span>
                {linkCopied ? 'Copied' : 'Copy'}
              </button>
              <span role="status" className="sr-only">
                {linkCopied ? 'Invite link copied' : ''}
              </span>
              {linkCopyStatus === 'failed' && (
                <span role="status" className="text-xs font-medium text-muted">
                  Clipboard unavailable — select and copy the link above.
                </span>
              )}
            </div>
          </>
        )}
      </div>
    </dialog>
  )
}
