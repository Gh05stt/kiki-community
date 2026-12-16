import { Fragment } from 'react'
import type { VouchPathNode } from '../lib/community'
import { DEMO_USER_ID } from '../lib/config'
import { Avatar } from './Avatar'

interface Props {
  targetName: string
  targetId: string
  path: VouchPathNode[]
  onOpen: (id: string) => void
}

function edgeLabel(prev: VouchPathNode, current: VouchPathNode) {
  if (current.edgeDirection === 'vouched_for_prev') {
    return prev.id === DEMO_USER_ID ? 'vouched for you' : `vouched for ${prev.firstName}`
  }
  return `vouched for ${current.firstName}`
}

export function VouchChain({ targetName, targetId, path, onOpen }: Props) {
  if (path.length < 2) return null
  const bridge = path.length >= 3 ? path[1] : null

  return (
    <section>
      <h2 className="text-lg font-bold tracking-tight">How you know {targetName}</h2>
      {bridge && <p className="mt-0.5 text-sm text-muted">Mutuals with {bridge.firstName}</p>}
      <div className="mt-5 flex items-start overflow-x-auto pb-2">
        {path.map((node, index) => {
          const isViewer = node.id === DEMO_USER_ID
          const isCurrent = node.id === targetId
          const clickable = !isViewer && !isCurrent
          const label = isViewer ? 'You' : node.firstName

          const nodeBody = (
            <span className="flex flex-col items-center gap-2 text-center">
              <Avatar
                member={{ initials: node.initials, avatar: node.avatar }}
                className={`size-14 rounded-full text-base ${
                  isViewer ? 'ring-2 ring-ink/80 ring-offset-2' : ''
                }`}
              />
              <span className="flex items-center gap-1 text-xs font-bold whitespace-nowrap text-ink">
                {label}
                {!isViewer && node.flag && <span aria-hidden>{node.flag}</span>}
              </span>
            </span>
          )

          return (
            <Fragment key={node.id}>
              {index > 0 && (
                <div className="flex min-w-[92px] flex-1 flex-col items-center px-2 pt-3.5">
                  <span className="mb-1.5 text-[11px] font-medium whitespace-nowrap text-muted">
                    {edgeLabel(path[index - 1], node)}
                  </span>
                  <span className="h-px w-full bg-ink/35" aria-hidden />
                </div>
              )}
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onOpen(node.id)}
                  className="shrink-0 rounded-2xl p-1 transition-transform hover:scale-105"
                >
                  {nodeBody}
                </button>
              ) : (
                <div className="shrink-0 p-1">{nodeBody}</div>
              )}
            </Fragment>
          )
        })}
      </div>
    </section>
  )
}
