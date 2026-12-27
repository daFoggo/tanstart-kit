import { createFileRoute } from "@tanstack/react-router"

import { AccountPage } from "@/features/account/components/account-page"
import { accountQuery } from "@/features/account/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/account")({
  loader: async ({ context }) => {
    await context.queryClient.query(accountQuery)
  },
  head: () => ({ meta: [{ title: m.account_title() }] }),
  component: AccountPage,
})
