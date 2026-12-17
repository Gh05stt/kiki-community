import { NetworkIntegrityError } from '../lib/community'

export function RequestError({ error, retry }: { error: Error; retry: () => void }) {
  return (
    <p role="alert" className="py-2 text-sm">
      {error instanceof NetworkIntegrityError
        ? 'These invitation records are inconsistent.'
        : 'Couldn’t load this information.'}{' '}
      <button
        type="button"
        className="font-bold text-wine underline underline-offset-2 hover:text-wine-dark"
        onClick={retry}
      >
        Retry
      </button>
    </p>
  )
}
