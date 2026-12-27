import { PageHeading } from "@workspace/core/components/page-heading"
import { Card, CardContent, CardHeader } from "@workspace/ui/components/card"
import { Frame, FrameFooter } from "@workspace/ui/components/frame"
import { Page } from "@workspace/ui/components/page"
import type { ReactNode } from "react"

import { LanguageSwitch } from "./language-switch"
import { ThemeSwitch } from "./theme-switch"

export function EntryPage({
  back,
  title,
  lead,
  children,
}: {
  back?: ReactNode
  title: string
  lead?: string
  children: ReactNode
}) {
  return (
    <Page size="sm">
      <div className="relative">
        {back && <div className="absolute bottom-full pb-2">{back}</div>}
        <Frame>
          <Card>
            <CardHeader>
              <PageHeading title={title} lead={lead} />
            </CardHeader>
            <CardContent>{children}</CardContent>
          </Card>
          <FrameFooter>
            <LanguageSwitch />
            <ThemeSwitch />
          </FrameFooter>
        </Frame>
      </div>
    </Page>
  )
}
