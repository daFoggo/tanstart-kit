import { useSuspenseQuery } from "@tanstack/react-query"
import { useRouterState } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Page } from "@workspace/ui/custom/page"

import { RoleBadges } from "@/components/role-badges"
import { TablePages } from "@/components/table-pages"
import { lastPage } from "@/lib/pages"
import { m } from "@/paraglide/messages"
import { usersQuery } from "../queries"
import type { UsersSearch } from "../schemas"

export function UsersPage({ search }: { search: UsersSearch }) {
  const { data } = useSuspenseQuery(usersQuery(search))
  const isLoading = useRouterState({ select: (state) => state.isLoading })
  const { page } = search
  const count = lastPage(data.total)

  return (
    <Page>
      <PageHeading title={m.users_title()} />
      <div className="overflow-hidden rounded-lg border">
        <Table
          className="sm:table-fixed"
          aria-label={m.users_title()}
          aria-busy={isLoading}
        >
          <TableHeader>
            <TableRow>
              <TableHead>{m.users_name()}</TableHead>
              <TableHead>{m.users_email()}</TableHead>
              <TableHead>{m.users_roles()}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.items.map(({ id, name, email, roles }) => (
              <TableRow key={id}>
                <TableCell className="wrap-anywhere whitespace-normal">
                  {name}
                </TableCell>
                <TableCell className="wrap-anywhere whitespace-normal">
                  {email ?? (
                    <span className="text-muted-foreground">
                      {m.no_email()}
                    </span>
                  )}
                </TableCell>
                <TableCell className="wrap-anywhere whitespace-normal">
                  <RoleBadges roles={roles} />
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <TablePages
        text={m.users_page({ page, count, total: data.total })}
        page={page}
        count={count}
      />
    </Page>
  )
}
