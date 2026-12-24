import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { m } from "@/paraglide/messages"
import { signOutMutation } from "../queries"

export function UserBar({ name }: { name: string }) {
  const signOut = useMutation(signOutMutation)
  const hydrated = useHydrated()

  return (
    <header className="flex items-center gap-4 border-b px-6 py-2 text-sm">
      <span>{name}</span>
      <Button
        variant="outline"
        disabled={!hydrated || signOut.isPending || signOut.isSuccess}
        onClick={() => {
          signOut.mutate()
        }}
      >
        {m.logout()}
      </Button>
      {signOut.isError && <p role="alert">{m.logout_failed()}</p>}
    </header>
  )
}
