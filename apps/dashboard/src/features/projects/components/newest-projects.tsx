import { useQuery } from "@tanstack/react-query"
import { Link, useHydrated } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { cn } from "@workspace/ui/lib/utils"
import { useRef } from "react"

import { formatDate } from "@/lib/format-date"
import { m } from "@/paraglide/messages"
import { newestProjectsQuery } from "../queries"
import type { Project } from "../schemas"
import { NoProjects } from "./no-projects"

export function NewestProjects({ isForbidden }: { isForbidden: boolean }) {
  const { data, errorUpdateCount, isFetching, refetch } =
    useQuery(newestProjectsQuery)
  const hydrated = useHydrated()
  const title = useRef<HTMLHeadingElement>(null)

  async function retry() {
    const { isSuccess } = await refetch()
    if (isSuccess) title.current?.focus()
  }

  return (
    <Card>
      <CardHeader className="flex flex-wrap justify-between gap-2">
        <CardTitle>
          <h2 ref={title} tabIndex={-1} className="outline-none">
            {m.projects_newest()}
          </h2>
        </CardTitle>
        {!isForbidden && data?.total !== 0 && (
          <CardAction>
            <Link
              to="/projects"
              className={cn(
                buttonVariants({ variant: "outline", size: "sm" }),
                "h-auto min-h-7 py-1 whitespace-normal"
              )}
            >
              {data
                ? m.projects_all_count({ total: data.total })
                : m.projects_all()}
            </Link>
          </CardAction>
        )}
      </CardHeader>
      <CardContent>
        {data && data.items.length > 0 && (
          <Rows projects={data.items.slice(0, 5)} />
        )}
        {data?.items.length === 0 && <NoProjects />}
        {!data && !isForbidden && errorUpdateCount === 0 && (
          <Skeleton className="h-56 w-full" />
        )}
        {!data && (isForbidden || errorUpdateCount > 0) && (
          <div className="grid justify-items-start gap-4">
            <FailureAlert key={errorUpdateCount}>
              {isForbidden ? m.projects_forbidden() : m.projects_load_failed()}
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
                {isFetching && (
                  <Spinner aria-hidden="true" data-icon="inline-start" />
                )}
                {m.error_retry()}
              </Button>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

function Rows({ projects }: { projects: Project[] }) {
  return (
    <Table className="sm:table-fixed" aria-label={m.projects_newest()}>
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
            <TableCell className="wrap-anywhere whitespace-normal">
              {name}
            </TableCell>
            <TableCell className="wrap-anywhere whitespace-normal">
              {owner}
            </TableCell>
            <TableCell>{formatDate(created_at)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
