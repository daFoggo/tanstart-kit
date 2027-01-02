import { createFileRoute } from "@tanstack/react-router"

import { StartPage } from "@/features/guides/components/start-page"
import { publicPage } from "@/lib/seo"
import { siteName } from "@/lib/site"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/")({
  head: () =>
    publicPage({
      path: "/",
      title: `${siteName}: ${m.start_title()}`,
      description: m.start_lead(),
      isTranslated: true,
    }),
  component: StartPage,
})
