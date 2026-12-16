import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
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
  const navigate = useNavigate()
  const [panel, setPanel] = useState<InfoPanel | null>(null)
  const [codeCopyStatus, setCodeCopyStatus] = useState<CopyStatus>('idle')
  const [linkCopyStatus, setLinkCopyStatus] = useState<CopyStatus>('idle')
  const copyTimer = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (copyTimer.current) window.clearTimeout(copyTimer.current)
    }
  }, [])

  const inviteUrl = new URL('/', window.location.origin)
  inviteUrl.search = `?invite=${DEMO_CLUB.code}`

  function open(id: string) {
    if (id === DEMO_USER_ID) {
      setPanel(null)
      void navigate('/profile')
      return
    }
    setPanel(null)
    void navigate(`/members/${encodeURIComponent(id)}`)
  }

  function openPanel(next: InfoPanel | null) {
    setLinkCopyStatus('idle')
    if (next !== 'Invite code copied') setCodeCopyStatus('idle')
    if (copyTimer.current) {
      window.clearTimeout(copyTimer.current)
      copyTimer.current = null
    }
    setPanel(next)
  }

  async function copyCode() {
    const ok = await writeClipboard(DEMO_CLUB.code)
    setCodeCopyStatus(ok ? 'copied' : 'failed')
    setPanel('Invite code copied')
  }

  async function copyLink() {
    const ok = await writeClipboard(inviteUrl.href)
    setLinkCopyStatus(ok ? 'copied' : 'failed')
    if (copyTimer.current) window.clearTimeout(copyTimer.current)
    copyTimer.current = window.setTimeout(() => setLinkCopyStatus('idle'), 1800)
  }

  return {
    viewer,
    network,
    open,
    panel,
    setPanel: openPanel,
    codeCopyStatus,
    linkCopyStatus,
    inviteUrl: inviteUrl.href,
    copyCode: () => void copyCode(),
    copyLink: () => void copyLink(),
  }
}
