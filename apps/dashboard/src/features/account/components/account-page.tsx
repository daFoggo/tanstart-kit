import { useSuspenseQuery } from "@tanstack/react-query"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Card } from "@workspace/ui/components/card"
import { Frame, FrameHeader, FrameTitle } from "@workspace/ui/components/frame"
import { Page } from "@workspace/ui/components/page"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableMissing,
  TableRow,
} from "@workspace/ui/components/table"
import type { ReactNode } from "react"

import { RoleBadges } from "@/components/role-badges"
import { m } from "@/paraglide/messages"
import { accountQuery } from "../queries"

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Frame>
      <FrameHeader>
        <FrameTitle>{title}</FrameTitle>
      </FrameHeader>
      <Card>
        <Table aria-label={title}>
          <TableBody>{children}</TableBody>
        </Table>
      </Card>
    </Frame>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <TableRow>
      <TableHead scope="row" className="w-2/5">
        {label}
      </TableHead>
      <TableCell wrap>{children}</TableCell>
    </TableRow>
  )
}

export function AccountPage() {
  const { data: account } = useSuspenseQuery(accountQuery)

  return (
    <Page>
      <PageHeading title={m.account_title()} />
      <Group title={m.account_profile()}>
        <Row label={m.account_name()}>{account.name}</Row>
        <Row label={m.account_email()}>
          {account.email ?? <TableMissing>{m.no_email()}</TableMissing>}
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
    </Page>
  )
}
