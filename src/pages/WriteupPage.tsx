import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router'
import { FeatureShowcase } from '../components/FeatureShowcase'
import { KikiLoader } from '../components/KikiLoader'
import { SchemaDiagram } from '../components/SchemaDiagram'
import { DataTable, InlineCode } from '../components/WriteupDataTable'
import { WriteupNav } from '../components/WriteupNav'
import { GITHUB_REPO_URL } from '../lib/config'
import { usePageIntro } from '../lib/usePageIntro'
import { refreshWriteupLayout, useActiveSection } from '../lib/useWriteupPage'
import { FEATURES } from '../lib/writeupContent'

const WRITEUP_IMAGES = FEATURES.map((feature) => feature.screenshot)

const articleColumnClass = 'mx-auto w-full max-w-[680px] px-6'
const sectionHeadingClass =
  'text-3xl leading-tight font-extrabold tracking-[-0.04em] text-ink sm:text-[36px]'
const subheadingClass = 'mt-14 text-xl font-extrabold tracking-tight text-ink'
const proseBodyClass = 'space-y-5 text-[16px] leading-[1.75] text-ink/85'
const proseClass = `mt-4 ${proseBodyClass}`

export function WriteupPage() {
  const { activeSection, scrollToSection } = useActiveSection()
  const { visible, ready, dismiss } = usePageIntro('writeup', {
    images: WRITEUP_IMAGES,
    onReady: refreshWriteupLayout,
  })

  return (
    <>
      {visible && <KikiLoader ready={ready} onDone={dismiss} />}
      <div inert={visible} className="min-h-dvh bg-white text-ink">
      <WriteupNav activeSection={activeSection} onSelectSection={scrollToSection} />

      <main className="pt-28 pb-32 sm:pt-36">
        {/* Intro */}
        <article
          id="intro"
          className={`${articleColumnClass} min-h-[50vh] scroll-mt-28 pb-20 sm:pb-24`}
        >
          <h1 className="text-4xl leading-[1.08] font-extrabold tracking-[-0.045em] text-ink sm:text-[48px]">
            Hey guys!
          </h1>
          <div className={`mt-7 ${proseBodyClass}`}>
            <p>
              In my interview, Rodger asked me how I’d conceptually build a feature which showed
              people how they’re connected to each other.
            </p>
            <p>
              I gave an answer at the time, but the more I thought about it, the more I figured I
              might as well build it out for you guys.
            </p>
          </div>
          <div className="mt-8">
            <Link
              to="/demo"
              className="inline-flex min-h-12 items-center gap-2 rounded-full bg-wine-dark px-5 text-sm font-bold text-white transition-colors hover:bg-wine"
            >
              <span>See the demo</span>
              <ArrowUpRight size={16} />
            </Link>
          </div>
        </article>

        <FeatureShowcase headingClass={sectionHeadingClass} />

        {/* Architecture */}
        <section id="architecture" className="scroll-mt-28 pt-24">
          <div className={articleColumnClass}>
            <h2 className={sectionHeadingClass}>How I built it</h2>
            <div className={proseClass}>
              <p>
                I built the app in React and TypeScript with Tailwind. Supabase hosts a Postgres
                database, and TanStack Query handles the fetching and caching in the browser.
              </p>
            </div>

            <h3 className={subheadingClass}>The Architecture</h3>
          </div>

          <SchemaDiagram />

          <div className={articleColumnClass}>
            <div className={`mt-10 ${proseBodyClass}`}>
              <p>
                I used 3 tables, which I’m sure is significantly less complex than Kiki’s actual
                architecture, but it was everything this feature needed.
              </p>
            </div>
            <DataTable
              label="What each table does"
              columns={['Table', 'Purpose']}
              rows={[
                {
                  key: 'users',
                  cells: [
                    <InlineCode key="t">users</InlineCode>,
                    'The member’s profile. Room details are included here too for simplicity.',
                  ],
                },
                {
                  key: 'vouches',
                  cells: [
                    <InlineCode key="t">vouches</InlineCode>,
                    'Keeps track of who invited who, along with the relationship’s visibility, status and timestamps.',
                  ],
                },
                {
                  key: 'reviews',
                  cells: [
                    <InlineCode key="t">reviews</InlineCode>,
                    'Connects the person writing a review to the person they’re reviewing, with context about how they know each other.',
                  ],
                },
              ]}
            />
            <div className={proseClass}>
              <p>The database can then tell me James invited Isabella.</p>
            </div>

            <h3 className={subheadingClass}>Whose profile am I looking at?</h3>
            <div className={proseClass}>
              <p>
                The profile page loads on open, and we keep track of two people, Isabella, the
                person you’re viewing, and you, the person the connection starts from.
              </p>
            </div>

            <h3 className={subheadingClass}>What's preloaded?</h3>
            <div className={proseClass}>
              <p>
                If you come from the Community page, we cache some of the network in the browser.
                TanStack Query reuses it, and shares an in-flight request when two components need
                the same thing.
              </p>
              <p>
                If a query hasn’t been used for more than 5 minutes, it can drop out of the cache.
              </p>
            </div>

            <h3 className={subheadingClass}>Validating the data?</h3>
            <div className={proseClass}>
              <p>
                The member ID format is validated before being sent to the database. Then, when the
                data comes back, the path is sorted and checked for edge cases, like someone
                vouching for themselves or having two inviters.
              </p>
              <p>Network errors are retried once.</p>
              <p>
                If the response says James invited himself, making another request probably won’t
                help, so a <InlineCode>NetworkIntegrityError</InlineCode> is raised and we don’t
                retry.
              </p>
            </div>

            <h3 className={subheadingClass}>How are you two connected?</h3>
            <div className={proseClass}>
              <p>
                Supabase has a handful of functions, which are called depending on what’s needed.
              </p>
            </div>
            <DataTable
              label="Supabase functions"
              columns={['Function', 'Purpose']}
              rows={[
                ['get_member_profile', 'Isabella’s profile information'],
                ['get_voucher_members', 'Who invited Isabella'],
                ['get_vouched_members', 'People a member has invited'],
                ['get_member_reviews', 'Reviews written about Isabella'],
                ['get_vouch_path', 'How you’re connected to Isabella'],
              ].map(([name, purpose]) => ({
                key: name,
                cells: [<InlineCode key="f">{name}</InlineCode>, purpose],
              }))}
            />
            <div className={proseClass}>
              <p>
                <InlineCode>get_vouch_path</InlineCode> takes the viewer and the member you’re
                looking at, and returns the steps between them.
              </p>
              <p>The browser only draws the path, while the database finds it.</p>
            </div>
          </div>
        </section>

        {/* Pagination */}
        <section id="pagination" className={`${articleColumnClass} scroll-mt-28 pt-24`}>
          <h2 className={sectionHeadingClass}>What if James has vouched for 1,000 people?</h2>
          <div className={proseClass}>
            <p>I do have a few questions about how James got that many invites, but...</p>
          </div>

          <h3 className={subheadingClass}>Load James’s list 20 people at a time.</h3>
          <div className={proseClass}>
            <p>
              The database returns up to 21 rows. The first 20 are users, and the extra row tells us
              if there's another page.
            </p>
            <p>
              Which saves us counting all 1,000 rows just to decide whether to show “Load more”.
            </p>
          </div>

          <h3 className={subheadingClass}>Keeping track of the last person seen.</h3>
          <div className={proseClass}>
            <p>The cursor uses the time the vouch was accepted and the vouch ID.</p>
          </div>
          <pre className="mt-5 overflow-x-auto rounded-2xl bg-surface px-5 py-4 text-[14px] leading-6 font-semibold text-ink">
            <code>ORDER BY accepted_at DESC, id DESC</code>
          </pre>
          <div className={proseClass}>
            <p>
              If two invites were accepted at exactly the same time, the ID breaks the tie. The
              outgoing index follows that same order for each inviter.
            </p>
            <p>
              Page two starts after person 20. Starting after person 21 would skip them entirely.
            </p>
          </div>
        </section>

        {/* Limitations */}
        <section id="limitations" className={`${articleColumnClass} scroll-mt-28 pt-24`}>
          <h2 className={sectionHeadingClass}>Limitations</h2>

          <h3 className={subheadingClass}>Would people want to show up here?</h3>
          <div className={proseClass}>
            <p>
              If I vouch for someone, I’m happy for them to know I did it. But, would I expect
              everyone else I’ve invited to be able to see that too?
            </p>
            <p>
              To solve this, we can add a toggle in a privacy settings menu, where members can
              control the visibility of their profile.
            </p>
          </div>

          <h3 className={subheadingClass}>A review can only tell you so much</h3>
          <div className={proseClass}>
            <p>
              Not everyone leaves one, and the ones that do get written tend to lean positive.
              People who had an awkward stay might not say anything.
            </p>
            <p>
              The room details are in the member profile, and reviews are attached to people. If
              Isabella moved, Amber’s review of the old flat could end up next to a photo of the new
              one.
            </p>
            <p>We could split reviews into two kinds: one for the person, and one for a booking.</p>
            <p>
              If it’s in scope, a low-cost LLM could further validate whether a review is about the
              person or the stay, and give the author a nudge if it doesn’t look like it matches a
              booking.
            </p>
          </div>
        </section>

        {/* Product thinking */}
        <section id="next" className={`${articleColumnClass} scroll-mt-28 pt-24`}>
          <h2 className={sectionHeadingClass}>One more thing</h2>
          <div className={proseClass}>
            <p>
              I built this from the guest’s POV, but I think it might be even more useful from the
              host’s side.
            </p>
            <p>
              Say I’m heading back to Auckland for Christmas and someone’s asked to stay in my room
              in London.
            </p>
            <p>
              Before I let them stay, I’d love to know if there’s someone I can message and ask,
              “Hey, how do you know them?”
            </p>
            <p>Perhaps we could try showing the connection on the booking request itself?</p>
          </div>
        </section>

        {/* Closing */}
        <div className={`${articleColumnClass} pt-24`}>
          <div className="rounded-[28px] bg-wine-dark p-8 text-white sm:p-10">
            <h2 className="text-2xl leading-tight font-extrabold tracking-[-0.03em] sm:text-[28px]">
              Anyways, have a look.
            </h2>
            <div className="mt-4 space-y-4 text-[16px] leading-[1.7] text-white/85">
              <p>
                Open a profile, see how you’re connected, then see what reviews have been written.
              </p>
              <p>
                I’m also curious, how close was this to what you had in mind when we first spoke?
              </p>
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link
                to="/demo"
                className="inline-flex min-h-12 items-center gap-2 rounded-full bg-white px-5 text-sm font-bold text-wine-dark transition-colors hover:bg-wine-soft"
              >
                <span>Open the demo</span>
                <ArrowUpRight size={16} />
              </Link>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-12 items-center gap-2 rounded-full border border-white/25 px-5 text-sm font-bold text-white transition-colors hover:bg-white/10"
              >
                <svg
                  viewBox="0 0 24 24"
                  width="16"
                  height="16"
                  fill="currentColor"
                  aria-hidden="true"
                >
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11.04 11.04 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.39-5.26 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
                </svg>
                <span>View on GitHub</span>
                <ArrowUpRight size={16} />
              </a>
            </div>
          </div>
          <p className="mt-10 text-[16px] leading-[1.75] text-ink/85">
            Best regards,
            <br />
            <span className="font-semibold text-ink">Baljot Toor</span>
          </p>
        </div>
      </main>
      </div>
    </>
  )
}
