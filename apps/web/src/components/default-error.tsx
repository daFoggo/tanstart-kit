import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { useRouter } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { useEffect } from "react"

export function DefaultError() {
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()

  // Without this, a failed query rethrows its old error on retry.
  useEffect(() => {
    reset()
  }, [reset])

  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>Something went wrong</h1>
      <Button className="mt-2" onClick={() => void router.invalidate()}>
        Try again
      </Button>
    </main>
  )
}
