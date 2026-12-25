import { createFileRoute } from "@tanstack/react-router"

import { PreferencesPage } from "@/features/preferences/components/preferences-page"
import { displayNameQuery } from "@/features/preferences/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/preferences")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
  },
  head: () => ({ meta: [{ title: m.preferences_title() }] }),
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: PreferencesPage,
})
