import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Page } from "@workspace/ui/components/page"

import { probeAdminQuery } from "../probe/queries"

export const Route = createFileRoute("/_authed/probe-admin")({
  loader: async ({ context }) => {
    await context.queryClient.query(probeAdminQuery)
  },
  head: () => ({ meta: [{ title: "Probe admin" }] }),
  component: ProbeAdmin,
})

function ProbeAdmin() {
  const { data: text } = useSuspenseQuery(probeAdminQuery)

  return (
    <Page data-marker="probe-page">
      <PageHeading title="Probe admin" />
      <p>{text}</p>
    </Page>
  )
}
