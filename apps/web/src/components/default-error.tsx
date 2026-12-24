import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { ForbiddenError } from "@/lib/forbidden"
import { m } from "@/paraglide/messages"

export function DefaultError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()

  if (error instanceof ForbiddenError) {
    return (
      <main className="container mx-auto p-4 pt-16">
        <h1>{m.error_forbidden_title()}</h1>
        <p>{m.error_forbidden_text()}</p>
        <Link to="/" className="underline">
          {m.error_forbidden_home()}
        </Link>
      </main>
    )
  }

  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>{m.error_title()}</h1>
      <Button
        className="mt-2"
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
