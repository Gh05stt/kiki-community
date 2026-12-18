import { Fragment } from 'react'
import { Link } from 'react-router'
import { isSameMemberId, memberPath, type VouchPathNode } from '../lib/community'
import { DEMO_USER_ID } from '../lib/config'
import { Avatar } from './Avatar'

interface Props {
  targetName: string
  targetId: string
  path: VouchPathNode[]
  isPending?: boolean
}

function edgeLabel(prev: VouchPathNode, current: VouchPathNode) {
  if (current.edgeDirection === 'vouched_for_prev') {
    return isSameMemberId(prev.id, DEMO_USER_ID)
      ? 'vouched for you'
      : `vouched for ${prev.firstName}`
  }
  if (current.edgeDirection === 'prev_vouched_for') {
    return `vouched for ${current.firstName}`
  }
  return 'connected to'
}

export function VouchChain({ targetName, targetId, path, isPending = false }: Props) {
  if (isPending) {
    return (
      <section role="status" aria-label="Loading connection path">
        <div className="h-6 w-48 rounded-lg bg-stone-100 motion-safe:animate-pulse" />
        <div className="mt-5 flex items-center gap-3 sm:gap-4">
          <div className="size-10 rounded-full bg-stone-100 motion-safe:animate-pulse sm:size-14" />
          <div className="h-px flex-1 bg-stone-100" />
          <div className="size-10 rounded-full bg-stone-100 motion-safe:animate-pulse sm:size-14" />
        </div>
      </section>
    )
  }

  if (path.length < 2) return null
  const bridge = path.length >= 3 ? path[1] : null
  const isCompact = path.length >= 4

  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight">How you know {targetName}</h2>
      {bridge && <p className="mt-0.5 text-sm text-muted">Mutuals with {bridge.firstName}</p>}
      <div className="mt-5 flex w-full items-start pb-2">
        {path.map((node, index) => {
          const isViewer = isSameMemberId(node.id, DEMO_USER_ID)
          const isCurrent = isSameMemberId(node.id, targetId)
          const clickable = !isViewer && !isCurrent
          const label = isViewer ? 'You' : node.firstName

          const nodeBody = (
            <span className="flex flex-col items-center gap-1.5 text-center sm:gap-2">
              <Avatar
                member={{ initials: node.initials, avatar: node.avatar }}
                className={`${isCompact ? 'size-9 text-xs' : 'size-10 text-sm'} rounded-full sm:size-14 sm:text-base ${
                  isViewer ? 'ring-2 ring-ink/80 ring-offset-1 sm:ring-offset-2' : ''
                }`}
              />
              <span className="flex items-center gap-0.5 text-[11px] font-bold whitespace-nowrap text-ink sm:gap-1 sm:text-xs">
                {label}
                {!isViewer && node.flag && <span aria-hidden>{node.flag}</span>}
              </span>
            </span>
          )

          return (
            <Fragment key={node.id}>
              {index > 0 && (
                <div
                  className={`mt-0.5 flex min-w-0 flex-1 flex-col items-center justify-center sm:mt-1 sm:min-h-14 sm:min-w-[92px] sm:px-2 ${
                    isCompact ? 'min-h-9 px-1' : 'min-h-10 px-1.5'
                  }`}
                >
                  <span
                    className={`mb-1 text-center leading-[1.15] font-medium text-muted sm:mb-1.5 sm:text-[11px] sm:whitespace-nowrap ${
                      isCompact ? 'text-[9px]' : 'text-[10px]'
                    }`}
                  >
                    {edgeLabel(path[index - 1], node)}
                  </span>
                  <span className="h-px w-full bg-ink/35" aria-hidden />
                </div>
              )}
              {clickable ? (
                <Link
                  to={memberPath(node.id)}
                  className="shrink-0 rounded-2xl p-0.5 transition-transform hover:scale-105 sm:p-1"
                >
                  {nodeBody}
                </Link>
              ) : (
                <div className="shrink-0 p-0.5 sm:p-1">{nodeBody}</div>
              )}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}
