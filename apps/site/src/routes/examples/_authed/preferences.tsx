import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"

import { currentUserQuery } from "@/features/auth/queries"
import { ExamplePage } from "@/features/examples/components/example-page"
import { DisplayNameForm } from "@/features/preferences/components/display-name-form"
import { displayNameQuery } from "@/features/preferences/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/_authed/preferences")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
  },
  head: () => ({ meta: [{ title: m.preferences_title() }] }),
  component: Preferences,
})

function Preferences() {
  const { data: user } = useSuspenseQuery(currentUserQuery)
  const { data: displayName } = useSuspenseQuery(displayNameQuery)

  return (
    <ExamplePage name="preferences">
      <h2 className="text-xl font-semibold tracking-tight wrap-anywhere">
        {m.preferences_hello({ name: displayName ?? user.name })}
      </h2>
      <DisplayNameForm />
    </ExamplePage>
  )
}
