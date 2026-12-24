import { useMutation } from "@tanstack/react-query"
import { Button } from "@workspace/ui/components/button"

import { signOutMutation } from "../queries"

export function UserBar({ name }: { name: string }) {
  const signOut = useMutation(signOutMutation)

  return (
    <header className="flex items-center gap-4 border-b px-6 py-2 text-sm">
      <span>{name}</span>
      <Button
        variant="outline"
        disabled={signOut.isPending || signOut.isSuccess}
        onClick={() => {
          signOut.mutate()
        }}
      >
        Sign out
      </Button>
      {signOut.isError && <p role="alert">Could not sign out. Try again.</p>}
    </header>
  )
}
