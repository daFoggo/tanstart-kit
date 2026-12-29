import {
  IconArrowDown,
  IconArrowUp,
  IconSearch,
  IconSelector,
} from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useRouterState } from "@tanstack/react-router"
import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { PageHeading } from "@workspace/core/components/page-heading"
import { ButtonLink } from "@workspace/ui/components/button"
import { Card } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Frame } from "@workspace/ui/components/frame"
import { Page } from "@workspace/ui/components/page"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"

import { TablePages } from "@/components/table-pages"
import { PAGE_SIZE, lastPage } from "@/lib/pages"
import { formatDate } from "@/lib/format-date"
import { m } from "@/paraglide/messages"
import { projectsQuery } from "../queries"
import { projectsSortSchema } from "../schemas"
import type { Project, ProjectsSearch } from "../schemas"
import { NewProjectDialog } from "./new-project-dialog"
import { NoProjects } from "./no-projects"
import { ClearSearch, ProjectSearch } from "./project-search"

const features = tableFeatures({ rowPaginationFeature, rowSortingFeature })
const column = createColumnHelper<typeof features, Project>()
const columns = column.columns([
  column.accessor("name", { header: () => m.projects_name() }),
  column.accessor("owner", { header: () => m.projects_owner() }),
  column.accessor("created_at", {
    id: "created",
    header: () => m.projects_created_at(),
    cell: ({ getValue }) => formatDate(getValue()),
  }),
])

export function ProjectsPage({ search }: { search: ProjectsSearch }) {
  const { data } = useSuspenseQuery(projectsQuery(search))
  const isLoading = useRouterState({ select: (state) => state.isLoading })
  const count = lastPage(data.total)
  const desc = search.sort.startsWith("-")
  const table = useTable({
    features,
    columns,
    data: data.items,
    rowCount: data.total,
    getRowId: (row) => row.id,
    manualPagination: true,
    manualSorting: true,
    enableSortingRemoval: false,
    sortDescFirst: false,
    state: {
      pagination: { pageIndex: search.page - 1, pageSize: PAGE_SIZE },
      sorting: [{ id: search.sort.replace("-", ""), desc }],
    },
  })

  return (
    <Page>
      <PageHeading title={m.projects_title()}>
        <NewProjectDialog />
      </PageHeading>
      <Frame>
        <ProjectSearch search={search} />
        <Card>
          {data.total === 0 && !search.q && <NoProjects />}
          {data.total === 0 && search.q && (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon" aria-hidden="true">
                  <IconSearch />
                </EmptyMedia>
                <EmptyTitle>{m.projects_empty()}</EmptyTitle>
                <EmptyDescription>
                  {m.projects_no_match({ q: search.q })}
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <ClearSearch search={search} variant="outline">
                  {m.projects_clear()}
                </ClearSearch>
              </EmptyContent>
            </Empty>
          )}
          {data.total > 0 && (
            <Table aria-label={m.projects_title()} aria-busy={isLoading}>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted()
                      const next = header.column.getNextSortingOrder()
                      return (
                        <TableHead
                          key={header.id}
                          aria-sort={
                            sorted
                              ? sorted === "asc"
                                ? "ascending"
                                : "descending"
                              : undefined
                          }
                        >
                          <ButtonLink
                            variant="ghost"
                            className="-mr-2 -ml-2.75"
                            render={
                              <Link
                                to="/projects"
                                activeOptions={{ exact: true }}
                                search={{
                                  ...search,
                                  sort: projectsSortSchema.parse(
                                    `${next === "desc" ? "-" : ""}${header.column.id}`
                                  ),
                                  page: 1,
                                }}
                              />
                            }
                          >
                            <table.FlexRender header={header} />
                            {!sorted && (
                              <IconSelector
                                aria-hidden="true"
                                data-icon="inline-end"
                              />
                            )}
                            {sorted === "asc" && (
                              <IconArrowUp
                                aria-hidden="true"
                                data-icon="inline-end"
                              />
                            )}
                            {sorted === "desc" && (
                              <IconArrowDown
                                aria-hidden="true"
                                data-icon="inline-end"
                              />
                            )}
                          </ButtonLink>
                        </TableHead>
                      )
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id}>
                    {row.getAllCells().map((cell) => (
                      <TableCell
                        key={cell.id}
                        wrap={cell.column.id !== "created"}
                      >
                        <table.FlexRender cell={cell} />
                      </TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </Card>
        <TablePages
          text={m.projects_page({
            page: search.page,
            count,
            total: data.total,
          })}
          page={search.page}
          count={count}
        />
      </Frame>
    </Page>
  )
}
