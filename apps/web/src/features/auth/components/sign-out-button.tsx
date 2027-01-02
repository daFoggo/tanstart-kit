import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { FormError } from "@/components/form-error"
import { m } from "@/paraglide/messages"
import { signOutMutation } from "../queries"

export function SignOutButton({ variant }: { variant: "default" | "outline" }) {
  const signOut = useMutation(signOutMutation)
  const hydrated = useHydrated()
  const isBusy = signOut.isPending || signOut.isSuccess

  return (
    <>
      <Button
        variant={variant}
        disabled={!hydrated || isBusy}
        focusableWhenDisabled={isBusy}
        onClick={() => {
          signOut.mutate()
        }}
      >
        {m.logout()}
      </Button>
      {signOut.isError && (
        <FormError
          error={signOut.error}
          fallback={m.logout_failed()}
          unanswered={m.logout_failed()}
        />
      )}
    </>
  )
}
