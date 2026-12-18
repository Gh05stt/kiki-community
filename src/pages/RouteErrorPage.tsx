import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { NotFoundPage } from './NotFoundPage'

export function RouteErrorPage() {
  const error = useRouteError()

  if (isRouteErrorResponse(error) && error.status === 404) {
    return <NotFoundPage />
  }

  return (
    <main className="mx-auto flex min-h-[70dvh] max-w-[640px] flex-col items-center justify-center px-5 pb-32 text-center">
      <p className="text-sm font-semibold text-wine">Error</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-ink">Something went wrong</h1>
      <p className="mt-2 text-sm text-muted">
        An unexpected error occurred while loading this page. Try reloading or returning home.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex min-h-12 items-center rounded-full bg-wine-dark px-6 text-sm font-semibold text-white transition-colors hover:bg-wine"
        >
          Reload page
        </button>
        <Link
          to="/demo"
          className="inline-flex min-h-12 items-center rounded-full bg-surface px-6 text-sm font-semibold text-ink transition-colors hover:bg-black/10"
        >
          Back to Community
        </Link>
      </div>
    </main>
  )
}
