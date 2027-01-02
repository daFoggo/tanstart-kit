import type * as React from "react"

import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Page } from "@workspace/ui/custom/page"

function StatePage({
  icon,
  title,
  description,
  children,
}: {
  icon: React.ReactNode
  title: React.ReactElement
  description: React.ReactNode
  children: React.ReactNode
}) {
  return (
    <Page>
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" aria-hidden="true">
            {icon}
          </EmptyMedia>
          <EmptyTitle>{title}</EmptyTitle>
          <EmptyDescription>{description}</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{children}</EmptyContent>
      </Empty>
    </Page>
  )
}

export { StatePage }
