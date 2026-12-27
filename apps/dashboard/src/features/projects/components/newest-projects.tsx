import { IconChevronRight } from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { Link, useHydrated } from "@tanstack/react-router"
import { ApiError } from "@workspace/core/errors/api-error"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import { Frame, FrameHeader, FrameTitle } from "@workspace/ui/components/frame"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { useRef } from "react"

import { formatDate } from "@/lib/format-date"
import { m } from "@/paraglide/messages"
import { newestProjectsQuery } from "../queries"
import type { Project } from "../schemas"
import { NoProjects } from "./no-projects"

export function NewestProjects() {
  const { data, error, errorUpdateCount, isFetching, refetch } =
    useQuery(newestProjectsQuery)
  const isForbidden = error instanceof ApiError && error.status === 403
  const hydrated = useHydrated()
  const title = useRef<HTMLHeadingElement>(null)

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) title.current?.focus()
  }

  return (
    <Frame>
      <FrameHeader>
        <FrameTitle ref={title} tabIndex={-1}>
          {m.projects_newest()}
        </FrameTitle>
        <ButtonLink variant="ghost" size="sm" render={<Link to="/projects" />}>
          {m.projects_all()}
          <IconChevronRight aria-hidden="true" data-icon="inline-end" />
        </ButtonLink>
      </FrameHeader>
      <Card>
        {data ? (
          <Rows projects={data.items.slice(0, 5)} />
        ) : (
          <CardContent className="grid justify-items-start gap-3">
            {errorUpdateCount > 0 ? (
              <>
                <FailureAlert key={errorUpdateCount}>
                  {isForbidden
                    ? m.projects_forbidden()
                    : m.projects_load_failed()}
                </FailureAlert>
                {!isForbidden && (
                  <Button
                    variant="outline"
                    disabled={!hydrated || isFetching}
                    focusableWhenDisabled={isFetching}
                    onClick={() => {
                      void retry()
                    }}
                  >
                    {m.error_retry()}
                  </Button>
                )}
              </>
            ) : (
              <Skeleton className="h-32 w-full" />
            )}
          </CardContent>
        )}
      </Card>
    </Frame>
  )
}

function Rows({ projects }: { projects: Project[] }) {
  if (projects.length === 0) {
    return <NoProjects />
  }
  return (
    <Table aria-label={m.projects_newest()}>
      <TableHeader>
        <TableRow>
          <TableHead>{m.projects_name()}</TableHead>
          <TableHead>{m.projects_owner()}</TableHead>
          <TableHead>{m.projects_created_at()}</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {projects.map(({ id, name, owner, created_at }) => (
          <TableRow key={id}>
            <TableCell wrap>{name}</TableCell>
            <TableCell wrap>{owner}</TableCell>
            <TableCell>{formatDate(created_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
