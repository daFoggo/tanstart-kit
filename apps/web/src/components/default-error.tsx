import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { ForbiddenError } from "@/lib/forbidden"

export function DefaultError({ error }: ErrorComponentProps) {
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()

  if (error instanceof ForbiddenError) {
    return (
      <main className="container mx-auto p-4 pt-16">
        <h1>You do not have access</h1>
        <p>Your account cannot open this page.</p>
        <Link to="/" className="underline">
          Go to the home page
        </Link>
      </main>
    )
  }

  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>Something went wrong</h1>
      <Button
        className="mt-2"
        onClick={() => {
          reset()
          void router.invalidate()
        }}
      >
        Try again
      </Button>
    </main>
  )
}
