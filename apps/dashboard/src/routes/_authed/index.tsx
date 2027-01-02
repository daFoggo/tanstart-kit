import { IconLayoutDashboard } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/custom/page"

import { currentUserQuery } from "@/features/auth/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/")({
  head: () => ({ meta: [{ title: m.home_title() }] }),
  component: Overview,
})

function Overview() {
  const { data: user } = useSuspenseQuery(currentUserQuery)

  return (
    <Page>
      <PageHeading title={m.home_hello({ name: user.name })} />
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" aria-hidden="true">
            <IconLayoutDashboard />
          </EmptyMedia>
          <EmptyTitle>{m.home_empty()}</EmptyTitle>
          <EmptyDescription>
            {m.home_empty_text()}
            {import.meta.env.DEV &&
              ` ${m.home_empty_guide({ file: "docs/add-a-feature.md" })}`}
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    </Page>
  )
}
