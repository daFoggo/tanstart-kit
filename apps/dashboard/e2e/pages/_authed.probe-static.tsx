import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Page } from "@workspace/ui/components/page"

export const Route = createFileRoute("/_authed/probe-static")({
  head: () => ({ meta: [{ title: "Probe static" }] }),
  component: ProbeStatic,
})

function ProbeStatic() {
  return (
    <Page data-marker="probe-page">
      <PageHeading title="Probe static" />
    </Page>
  )
}
