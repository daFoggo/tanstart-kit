import { useMutation } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"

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
        {isBusy && <Spinner aria-hidden="true" data-icon="inline-start" />}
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
