import { IconFolder } from "@tabler/icons-react"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"

import { m } from "@/paraglide/messages"

export function NoProjects() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon" aria-hidden="true">
          <IconFolder />
        </EmptyMedia>
        <EmptyTitle>{m.projects_none()}</EmptyTitle>
        <EmptyDescription>{m.projects_none_text()}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
