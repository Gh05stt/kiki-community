import { useFeatureShowcase } from '../lib/useWriteupPage'
import { FEATURES, type Feature } from '../lib/writeupContent'

const screenshotFrameClass =
  'overflow-hidden rounded-[20px] border border-black/8 bg-white shadow-[0_18px_50px_rgba(13,33,29,0.10)]'
const pinnedOnly = 'hidden pinned:block'
const unpinnedOnly = 'pinned:hidden'

function Screenshot({ feature, eager = false }: { feature: Feature; eager?: boolean }) {
  return (
    <img
      src={feature.screenshot}
      alt={feature.screenshotAlt}
      width={1600}
      height={1025}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      className="block h-auto w-full"
    />
  )
}

function FeatureDetails({ feature, index }: { feature: Feature; index?: number }) {
  return (
    <>
      {index !== undefined && (
        <p className="mb-2 text-sm font-semibold text-wine tabular-nums">
          {index + 1} of {FEATURES.length}
        </p>
      )}
      <h3 className="text-2xl leading-tight font-extrabold tracking-[-0.03em] text-ink sm:text-[28px]">
        {feature.title}
      </h3>
      <p className="mt-3 text-[16px] leading-7 text-ink/80">{feature.summary}</p>
      <ul className="mt-4 list-disc space-y-2 pl-5 text-[15px] leading-6 text-ink/70 marker:text-wine/60">
        {feature.details.map((detail) => (
          <li key={detail}>{detail}</li>
        ))}
      </ul>
    </>
  )
}

export function FeatureShowcase({ headingClass }: { headingClass: string }) {
  const { containerRef, activeIndex, jumpToFeature } = useFeatureShowcase(FEATURES.length)

  return (
    <section id="features" className="scroll-mt-28 bg-[#faf8f8]">
      <div
        ref={containerRef}
        className="py-24 sm:py-28 pinned:flex pinned:min-h-dvh pinned:items-center pinned:py-16"
      >
        <div className="mx-auto grid w-full max-w-[1200px] items-center gap-x-16 px-6 sm:px-10 xl:pl-[max(2.5rem,calc(200px-(100vw-1200px)/2))] pinned:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div>
            <h2 className={`max-w-[18ch] ${headingClass}`}>So, this is what I built.</h2>

            {/* Pinned: one feature at a time, swapped by scroll. */}
            <div className={`mt-10 gap-4 ${pinnedOnly} pinned:flex`}>
              <div className="flex flex-col gap-1.5">
                {FEATURES.map((feature, index) => (
                  <button
                    key={feature.id}
                    type="button"
                    aria-label={`Show ${feature.title}`}
                    aria-current={index === activeIndex ? 'step' : undefined}
                    onClick={() => jumpToFeature(index)}
                    className="group flex min-h-6 w-6 flex-1 justify-center"
                  >
                    <span
                      className={`w-1 rounded-full transition-colors duration-300 ${
                        index <= activeIndex ? 'bg-wine' : 'bg-black/12 group-hover:bg-black/25'
                      }`}
                    />
                  </button>
                ))}
              </div>
              <div className="grid min-w-0 flex-1">
                {FEATURES.map((feature, index) => (
                  <div
                    key={feature.id}
                    data-showcase-text
                    aria-hidden={index !== activeIndex}
                    className="col-start-1 row-start-1"
                  >
                    <FeatureDetails feature={feature} index={index} />
                  </div>
                ))}
              </div>
            </div>

            {/* Unpinned: every feature with its screenshot. */}
            <ol className={`mt-12 space-y-16 ${unpinnedOnly}`}>
              {FEATURES.map((feature, index) => (
                <li key={feature.id}>
                  <FeatureDetails feature={feature} index={index} />
                  <div className={`mt-8 ${screenshotFrameClass}`}>
                    <Screenshot feature={feature} />
                  </div>
                </li>
              ))}
            </ol>
          </div>

          <div className={`${pinnedOnly} ${screenshotFrameClass}`}>
            <div className="grid">
              {FEATURES.map((feature, index) => (
                <div
                  key={feature.id}
                  data-showcase-media
                  aria-hidden={index !== activeIndex}
                  className="col-start-1 row-start-1"
                >
                  <Screenshot feature={feature} eager={index === 0} />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
