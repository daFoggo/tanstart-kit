import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldTitle,
} from "@workspace/ui/components/field"
import { Page } from "@workspace/ui/custom/page"

import { LanguageSwitch } from "@/components/language-switch"
import { ThemeSwitch } from "@/components/theme-switch"
import { DisplayNameForm } from "@/features/preferences/components/display-name-form"
import { displayNameQuery } from "@/features/preferences/queries"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/_authed/preferences")({
  loader: async ({ context }) => {
    await context.queryClient.query(displayNameQuery)
  },
  head: () => ({ meta: [{ title: m.preferences_title() }] }),
  component: Preferences,
})

function Preferences() {
  return (
    <Page>
      <PageHeading title={m.preferences_title()} />
      <DisplayNameForm />
      <Card className="max-w-2xl">
        <CardContent>
          <FieldGroup>
            <Field orientation="responsive" className="flex-wrap">
              <FieldContent>
                <FieldTitle>{m.theme_label()}</FieldTitle>
                <FieldDescription>{m.preferences_theme()}</FieldDescription>
              </FieldContent>
              <ThemeSwitch showNames />
            </Field>
            <Field orientation="responsive">
              <FieldContent>
                <FieldTitle>{m.language_label()}</FieldTitle>
                <FieldDescription>{m.preferences_language()}</FieldDescription>
              </FieldContent>
              <LanguageSwitch showNames />
            </Field>
          </FieldGroup>
        </CardContent>
      </Card>
    </Page>
  )
}
