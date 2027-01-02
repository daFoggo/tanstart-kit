import { useSuspenseQuery } from "@tanstack/react-query"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
} from "@workspace/ui/components/table"
import type { ReactNode } from "react"

import { RoleBadges } from "@/components/role-badges"
import { m } from "@/paraglide/messages"
import { accountQuery } from "../queries"

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{title}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Table aria-label={title}>
          <TableBody>{children}</TableBody>
        </Table>
      </CardContent>
    </Card>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <TableRow>
      <TableHead scope="row" className="w-2/5 pl-0 whitespace-normal">
        {label}
      </TableHead>
      <TableCell className="pr-0 wrap-anywhere whitespace-normal">
        {children}
      </TableCell>
    </TableRow>
  )
}

export function AccountDetails() {
  const { data: account } = useSuspenseQuery(accountQuery)

  return (
    <div className="flex flex-col gap-4">
      <Group title={m.account_profile()}>
        <Row label={m.account_name()}>{account.name}</Row>
        <Row label={m.account_email()}>
          {account.email ?? (
            <span className="text-muted-foreground">{m.no_email()}</span>
          )}
        </Row>
      </Group>
      <Group title={m.account_session()}>
        <Row label={m.account_provider()}>
          {account.provider ?? m.account_password()}
        </Row>
        <Row label={m.account_roles()}>
          <RoleBadges roles={account.roles} />
        </Row>
      </Group>
    </div>
  )
}
