import { createFileRoute } from "@tanstack/react-router"

import { AccountDetails } from "@/features/account/components/account-details"
import { accountQuery } from "@/features/account/queries"
import { ExamplePage } from "@/features/examples/components/example-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/_authed/account")({
  loader: async ({ context }) => {
    await context.queryClient.query(accountQuery)
  },
  head: () => ({ meta: [{ title: m.account_title() }] }),
  component: Account,
})

function Account() {
  return (
    <ExamplePage name="account">
      <AccountDetails />
    </ExamplePage>
  )
}
