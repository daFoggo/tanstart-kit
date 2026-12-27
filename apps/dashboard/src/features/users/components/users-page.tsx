import { useSuspenseQuery } from "@tanstack/react-query"
import { useRouterState } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Card } from "@workspace/ui/components/card"
import { Frame } from "@workspace/ui/components/frame"
import { Page } from "@workspace/ui/components/page"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableMissing,
  TableRow,
} from "@workspace/ui/components/table"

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
      <Frame>
        <Card>
          <Table aria-label={m.users_title()} aria-busy={isLoading}>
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
                  <TableCell wrap>{name}</TableCell>
                  <TableCell wrap>
                    {email ?? <TableMissing>{m.no_email()}</TableMissing>}
                  </TableCell>
                  <TableCell wrap>
                    <RoleBadges roles={roles} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
        <TablePages
          text={m.users_page({ page, count, total: data.total })}
          page={page}
          count={count}
        />
      </Frame>
    </Page>
  )
}
