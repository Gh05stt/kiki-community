import { useEffect, useId, useRef } from 'react'
import { hasSeenIntro, type PageIntroKey } from '../lib/usePageIntro'

export function IntroHydrateFallback() {
  const pathname = typeof window === 'undefined' ? '' : window.location.pathname
  const normalized = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const page: PageIntroKey | null =
    normalized === '/' ? 'writeup' : normalized === '/demo' ? 'community' : null
  if (!page || hasSeenIntro(page)) return null
  return <div className="fixed inset-0 z-50 bg-wine" aria-hidden="true" />
}

interface Props {
  ready: boolean
  onDone: () => void
}

const drawKeyframes: Keyframe[] = [
  { strokeDashoffset: 1, opacity: 0 },
  { strokeDashoffset: 0.99, opacity: 1, offset: 0.01 },
  { strokeDashoffset: 0, opacity: 1 },
]

const drawTimings: Record<string, KeyframeAnimationOptions> = {
  thread: { duration: 140, delay: 10, easing: 'linear', fill: 'both' },
  loop: { duration: 340, delay: 150, easing: 'linear', fill: 'both' },
  tail: { duration: 140, delay: 490, easing: 'ease-out', fill: 'both' },
}

export function KikiLoader({ ready, onDone }: Props) {
  const svgRef = useRef<SVGSVGElement>(null)
  const idPrefix = useId()
  const threadId = `${idPrefix}-thread`
  const heartId = `${idPrefix}-heart`
  const tailId = `${idPrefix}-tail`
  const leftClipId = `${idPrefix}-left`
  const rightClipId = `${idPrefix}-right`
  const crossingClipId = `${idPrefix}-crossing`

  useEffect(() => {
    const svg = svgRef.current
    if (!svg || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return

    const animations: Animation[] = []
    for (const use of svg.querySelectorAll<SVGUseElement>('use[data-part]')) {
      const timing = drawTimings[use.dataset.part ?? '']
      if (timing && typeof use.animate === 'function') {
        animations.push(use.animate(drawKeyframes, timing))
      }
    }

    return () => {
      for (const animation of animations) animation.cancel()
    }
  }, [])

  return (
    <div
      role="status"
      aria-label="Loading Kiki"
      data-ready={ready}
      onTransitionEnd={(event) => {
        if (ready && event.target === event.currentTarget) onDone()
      }}
      className="fixed inset-0 z-50 grid place-items-center bg-wine text-white transition-[opacity,visibility] duration-[420ms] ease-in-out motion-reduce:duration-100 data-[ready=true]:invisible data-[ready=true]:opacity-0"
    >
      <svg
        ref={svgRef}
        aria-hidden="true"
        className="w-40 sm:w-48"
        viewBox="24 18 96 68"
        fill="none"
        stroke="currentColor"
        strokeWidth="10.5"
        strokeLinecap="round"
      >
        <defs>
          <path id={threadId} pathLength="1" d="M37 57 C52 61 78 61 78 44" />
          <path
            id={heartId}
            pathLength="1"
            d="M78 44 C78 24 47 24 47 46 C47 60 61 74 72 74 S97 60 97 46 C97 24 66 24 66 44"
          />
          <path id={tailId} pathLength="1" d="M66 44 C66 61 92 61 107 57" />
          <clipPath id={leftClipId}>
            <path d="M30 43 H57 L65 72 H30 Z" />
          </clipPath>
          <clipPath id={rightClipId}>
            <path d="M83 43 H114 V72 H74 Z" />
          </clipPath>
          <clipPath id={crossingClipId}>
            <path d="M56 43 H86 V67 H67 Z" />
          </clipPath>
        </defs>
        <use href={`#${threadId}`} data-part="thread" strokeDasharray="1 2" />
        <g>
          <use
            href={`#${heartId}`}
            data-part="loop"
            clipPath={`url(#${leftClipId})`}
            className="stroke-wine"
            strokeWidth="14.5"
            strokeDasharray="1 2"
          />
          <use href={`#${heartId}`} data-part="loop" strokeDasharray="1 2" />
        </g>
        <g>
          <use
            href={`#${tailId}`}
            data-part="tail"
            clipPath={`url(#${rightClipId})`}
            className="stroke-wine"
            strokeWidth="14.5"
            strokeDasharray="1 2"
          />
          <use href={`#${tailId}`} data-part="tail" strokeDasharray="1 2" />
        </g>
        {/* Weave the first strand back over the last at the centre. */}
        <g clipPath={`url(#${crossingClipId})`}>
          <use
            href={`#${threadId}`}
            data-part="thread"
            className="stroke-wine"
            strokeWidth="14"
            strokeDasharray="1 2"
          />
          <use href={`#${threadId}`} data-part="thread" strokeDasharray="1 2" />
        </g>
      </svg>
    </div>
  )
}
