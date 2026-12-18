import { useEffect, useRef, useState } from 'react'
import { DEMO_CLUB, DEMO_USER_ID } from './config'
import { useMemberProfile, useMyNetwork } from './useNetwork'

export type InfoPanel = 'How it works' | 'Invite a friend' | 'Invite code copied'
export type CopyStatus = 'idle' | 'copied' | 'failed'

async function writeClipboard(text: string) {
  if (!navigator.clipboard?.writeText) return false
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}

export function useCommunityPage() {
  const viewer = useMemberProfile(DEMO_USER_ID)
  const network = useMyNetwork()
  const [panel, setPanel] = useState<InfoPanel | null>(null)
  const [codeCopyStatus, setCodeCopyStatus] = useState<CopyStatus>('idle')
  const [linkCopyStatus, setLinkCopyStatus] = useState<CopyStatus>('idle')
  const copyTimer = useRef<number | null>(null)
  const actionSeq = useRef(0)
  const mounted = useRef(true)

  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      if (copyTimer.current) window.clearTimeout(copyTimer.current)
    }
  }, [])

  const inviteUrl = new URL('/demo', window.location.origin)
  inviteUrl.search = `?invite=${DEMO_CLUB.code}`

  function openPanel(next: InfoPanel | null) {
    actionSeq.current += 1
    setLinkCopyStatus('idle')
    if (next !== 'Invite code copied') setCodeCopyStatus('idle')
    if (copyTimer.current) {
      window.clearTimeout(copyTimer.current)
      copyTimer.current = null
    }
    setPanel(next)
  }

  async function copyCode() {
    const seq = ++actionSeq.current
    const ok = await writeClipboard(DEMO_CLUB.code)
    if (!mounted.current || seq !== actionSeq.current) return
    setCodeCopyStatus(ok ? 'copied' : 'failed')
    setPanel('Invite code copied')
  }

  async function copyLink() {
    const seq = ++actionSeq.current
    const ok = await writeClipboard(inviteUrl.href)
    if (!mounted.current || seq !== actionSeq.current) return
    setLinkCopyStatus(ok ? 'copied' : 'failed')
    if (copyTimer.current) {
      window.clearTimeout(copyTimer.current)
      copyTimer.current = null
    }
    if (ok) {
      copyTimer.current = window.setTimeout(() => setLinkCopyStatus('idle'), 1800)
    }
  }

  return {
    viewer,
    network,
    panel,
    setPanel: openPanel,
    codeCopyStatus,
    linkCopyStatus,
    inviteUrl: inviteUrl.href,
    copyCode: () => void copyCode(),
    copyLink: () => void copyLink(),
  }
}
