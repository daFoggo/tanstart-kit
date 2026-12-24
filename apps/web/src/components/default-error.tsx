import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useHydrated, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { ApiError } from "@/lib/api-error"
import { m } from "@/paraglide/messages"

const unavailable = new Set([429, 502, 503, 504])

export function DefaultError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const hydrated = useHydrated()
  const { reset } = useQueryErrorResetBoundary()
  const status = error instanceof ApiError ? error.status : 500

  if (status === 403) {
    return (
      <main className="container mx-auto p-4 pt-16">
        <h1>{m.error_forbidden_title()}</h1>
        <p>{m.error_forbidden_text()}</p>
        <Link to="/" className="underline">
          {m.error_home()}
        </Link>
      </main>
    )
  }

  return (
    <main className="container mx-auto p-4 pt-16">
      {unavailable.has(status) ? (
        <>
          <h1>{m.error_unavailable_title()}</h1>
          <p>{m.error_unavailable_text()}</p>
        </>
      ) : (
        <h1>{m.error_title()}</h1>
      )}
      <Button
        className="mt-2"
        disabled={!hydrated}
        onClick={() => {
          reset()
          void router.invalidate()
        }}
      >
        {m.error_retry()}
      </Button>
    </main>
  )
}
