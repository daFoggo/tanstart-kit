import {
  Card,
  CardContent,
  CardDescription,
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

import { samplePassword, samplePeople } from "@/lib/sample-people"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"
import { PasswordForm } from "./password-form"

export function SignInExample() {
  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{m.login_title()}</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <PasswordForm
            provider="password"
            submitLabel={m.login_title()}
            returnTo={localizeHref("/examples/account")}
          />
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>{m.sample_people()}</h2>
          </CardTitle>
          <CardDescription>{m.sample_people_text()}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table aria-label={m.sample_people()}>
            <TableBody>
              {Object.values(samplePeople).map(({ name, email }) => (
                <TableRow key={email}>
                  <TableHead scope="row" className="pl-0 whitespace-normal">
                    {name}
                  </TableHead>
                  <TableCell className="pr-0 wrap-anywhere whitespace-normal">
                    {email}
                  </TableCell>
                </TableRow>
              ))}
              <TableRow>
                <TableHead scope="row" className="pl-0 whitespace-normal">
                  {m.login_password()}
                </TableHead>
                <TableCell className="pr-0">{samplePassword}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
