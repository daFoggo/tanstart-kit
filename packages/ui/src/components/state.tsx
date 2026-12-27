import * as React from "react"

import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
} from "@workspace/ui/components/empty"
import { Page, PageDescription } from "@workspace/ui/components/page"

function StatePage({
  icon,
  title,
  description,
  children,
  ...props
}: Omit<React.ComponentProps<typeof Page>, "size" | "title"> & {
  icon: React.ReactNode
  title: React.ReactElement
  description?: React.ReactNode
}) {
  return (
    <Page size="sm" {...props}>
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon" aria-hidden="true">
            {icon}
          </EmptyMedia>
          {title}
          {description && <PageDescription>{description}</PageDescription>}
        </EmptyHeader>
        <EmptyContent>{children}</EmptyContent>
      </Empty>
    </Page>
  )
}

export { StatePage }
