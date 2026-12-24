import { createFileRoute } from "@tanstack/react-router"

import { AccountPage } from "@/features/account/components/account-page"
import { profileQuery } from "@/features/account/queries"

export const Route = createFileRoute("/_authed/account")({
  loader: async ({ context }) => {
    await context.queryClient.query(profileQuery)
  },
  component: AccountPage,
})
