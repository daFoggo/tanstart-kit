import { IconArrowDown, IconArrowUp } from "@tabler/icons-react"
import { useSuspenseQuery } from "@tanstack/react-query"
import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import {
  createColumnHelper,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from "@tanstack/react-table"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { projectsQuery } from "../queries"
import { PAGE_SIZE, projectsSearchSchema, projectsSortSchema } from "../schemas"
import type { Project, ProjectsSearch } from "../schemas"
import { NewProjectForm } from "./new-project-form"

const features = tableFeatures({ rowPaginationFeature, rowSortingFeature })
const column = createColumnHelper<typeof features, Project>()
const columns = column.columns([
  column.accessor("name", { header: () => m.projects_name() }),
  column.accessor("owner", { header: () => m.projects_owner() }),
])

const pageLink = buttonVariants({
  variant: "outline",
  className: "aria-disabled:pointer-events-none aria-disabled:opacity-50",
})

export function ProjectsPage({ search }: { search: ProjectsSearch }) {
  const { data } = useSuspenseQuery(projectsQuery(search))
  const navigate = useNavigate()
  const visit = useLocation({ select: ({ href }) => href })
  const q = useLocation({
    select: (location) => projectsSearchSchema.parse(location.search).q,
  })
  const [draft, setDraft] = useState({ visit, text: q })
  // why: Back, Forward and a sort open another URL, which has its own search text
  if (draft.visit !== visit) setDraft({ visit, text: q })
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
    <main className="flex flex-col gap-4 p-6 text-sm">
      <h1 className="font-medium">{m.projects_title()}</h1>
      <search>
        <form
          className="flex max-w-sm gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            void navigate({
              to: "/projects",
              search: { ...search, q: draft.text, page: 1 },
            })
          }}
        >
          <input type="hidden" name="sort" value={search.sort} />
          <Input
            type="search"
            name="q"
            maxLength={100}
            // why: the browser keeps text entered before hydration, React does not know it
            ref={(input) => {
              if (input && input.value !== draft.text) {
                setDraft({ visit, text: input.value })
              }
            }}
            value={draft.text}
            onChange={(event) => {
              setDraft({ visit, text: event.target.value })
            }}
            aria-label={m.projects_search()}
          />
          <Button type="submit" variant="outline">
            {m.projects_search()}
          </Button>
        </form>
      </search>
      <Table>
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
                    <Link
                      className="inline-flex items-center gap-1"
                      to="/projects"
                      search={{
                        ...search,
                        sort: projectsSortSchema.parse(
                          `${next === "desc" ? "-" : ""}${header.column.id}`
                        ),
                        page: 1,
                      }}
                    >
                      <table.FlexRender header={header} />
                      {sorted === "asc" && (
                        <IconArrowUp aria-hidden="true" className="size-4" />
                      )}
                      {sorted === "desc" && (
                        <IconArrowDown aria-hidden="true" className="size-4" />
                      )}
                    </Link>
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
                <TableCell key={cell.id}>
                  <div className="min-w-24 wrap-anywhere whitespace-normal">
                    <table.FlexRender cell={cell} />
                  </div>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {data.total === 0 && <p>{m.projects_empty()}</p>}
      <nav aria-label={m.projects_pages()} className="flex items-center gap-2">
        <Link
          to="/projects"
          search={{ ...search, page: search.page - 1 }}
          disabled={!table.getCanPreviousPage()}
          className={pageLink}
        >
          {m.projects_previous()}
        </Link>
        <span>
          {m.projects_page({
            page: search.page,
            count: Math.max(table.getPageCount(), 1),
          })}
        </span>
        <Link
          to="/projects"
          search={{ ...search, page: search.page + 1 }}
          disabled={!table.getCanNextPage()}
          className={pageLink}
        >
          {m.projects_next()}
        </Link>
      </nav>
      <NewProjectForm />
    </main>
  )
}
