import { createFileRoute } from "@tanstack/react-router"
import { PageHeading } from "@workspace/core/components/page-heading"
import { Frame } from "@workspace/ui/components/frame"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"
import { Page } from "@workspace/ui/components/page"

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
      <Frame>
        <DisplayNameForm />
        <Item variant="panel">
          <ItemContent>
            <ItemTitle>{m.theme_label()}</ItemTitle>
            <ItemDescription>{m.preferences_theme()}</ItemDescription>
          </ItemContent>
          <ItemActions className="flex-wrap">
            <ThemeSwitch showNames />
          </ItemActions>
        </Item>
        <Item variant="panel">
          <ItemContent>
            <ItemTitle>{m.language_label()}</ItemTitle>
            <ItemDescription>{m.preferences_language()}</ItemDescription>
          </ItemContent>
          <ItemActions>
            <LanguageSwitch showNames />
          </ItemActions>
        </Item>
      </Frame>
    </Page>
  )
}
