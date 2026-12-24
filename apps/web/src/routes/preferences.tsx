import { createFileRoute } from "@tanstack/react-router"

import { PreferencesPage } from "@/features/preferences/components/preferences-page"
import { displayNameQuery } from "@/features/preferences/queries"

export const Route = createFileRoute("/preferences")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  component: PreferencesPage,
})
