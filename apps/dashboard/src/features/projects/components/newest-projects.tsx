import { IconChevronRight } from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { Link, useHydrated } from "@tanstack/react-router"
import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Frame,
  FrameFooter,
  FrameHeader,
  FrameTitle,
} from "@workspace/ui/components/frame"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Skeleton } from "@workspace/ui/components/skeleton"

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
    <Frame>
      <FrameHeader>
        <FrameTitle ref={title} tabIndex={-1}>
          {m.projects_newest()}
        </FrameTitle>
      </FrameHeader>
      {data && data.items.length > 0 && (
        <Rows projects={data.items.slice(0, 5)} />
      )}
      {data?.items.length === 0 && (
        <Card>
          <NoProjects />
        </Card>
      )}
      {!data && (
        <Card>
          <CardContent className="grid justify-items-start gap-3">
            {isForbidden || errorUpdateCount > 0 ? (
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
              <Skeleton className="h-80 w-full" />
            )}
          </CardContent>
        </Card>
      )}
      {!isForbidden && data?.total !== 0 && (
        <FrameFooter>
          <ButtonLink
            variant="ghost"
            size="wrap"
            className="-ml-2.75 shrink"
            render={<Link to="/projects" />}
          >
            {data
              ? m.projects_all_count({ total: data.total })
              : m.projects_all()}
            <IconChevronRight aria-hidden="true" data-icon="inline-end" />
          </ButtonLink>
        </FrameFooter>
      )}
    </Frame>
  )
}

function Rows({ projects }: { projects: Project[] }) {
  return (
    <ItemGroup className="gap-1.5" aria-label={m.projects_newest()}>
      {projects.map(({ id, name, owner, created_at }) => (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- ItemGroup is a div with role="list", where an li is not valid
        <Item key={id} variant="panel" role="listitem">
          <ItemContent>
            <ItemTitle>{name}</ItemTitle>
            <ItemDescription>
              {m.projects_by({ owner, date: formatDate(created_at) })}
            </ItemDescription>
          </ItemContent>
        </Item>
      ))}
    </ItemGroup>
  )
}
