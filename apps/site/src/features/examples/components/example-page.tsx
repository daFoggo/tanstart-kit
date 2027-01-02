import { Link, useHydrated } from "@tanstack/react-router"
import { PageName } from "@workspace/core/components/page-heading"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { Page } from "@workspace/ui/custom/page"
import type { ReactNode } from "react"
import { guides } from "virtual:guides"

import { m } from "@/paraglide/messages"
import { examples } from "../examples"
import type { ExampleName } from "../types"
import { ExampleCode } from "./example-code"

export function ExamplePage({
  name,
  children,
}: {
  name: ExampleName
  children: ReactNode
}) {
  const { title, text, guides: names } = examples[name]
  const hydrated = useHydrated()

  return (
    <Page className="mx-auto max-w-5xl gap-6 px-4 py-8 md:px-8 md:py-10">
      <div className="flex flex-col gap-2">
        <PageName className="font-heading text-3xl font-semibold tracking-tight text-balance">
          {title()}
        </PageName>
        <p className="max-w-prose text-lg text-pretty text-muted-foreground">
          {text()}
        </p>
        <p className="flex flex-wrap gap-x-3 text-sm text-muted-foreground">
          {m.examples_guides()}
          {guides
            .filter((guide) => names.includes(guide.name))
            .map((guide) => (
              <Link
                key={guide.name}
                to="/docs/{-$name}"
                params={{ name: guide.name }}
                preload="intent"
                lang="en"
                className="font-medium text-foreground underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground"
              >
                {guide.title}
              </Link>
            ))}
        </p>
      </div>
      <Tabs defaultValue="preview" className="gap-4">
        <TabsList className="max-w-full flex-wrap group-data-horizontal/tabs:h-auto">
          <TabsTrigger value="preview">{m.examples_preview()}</TabsTrigger>
          <TabsTrigger value="code" disabled={!hydrated}>
            {m.examples_code()}
          </TabsTrigger>
        </TabsList>
        <TabsContent
          value="preview"
          keepMounted
          className="flex min-w-0 flex-col gap-4 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        >
          {children}
        </TabsContent>
        <TabsContent
          value="code"
          className="min-w-0 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        >
          <ExampleCode name={name} />
        </TabsContent>
      </Tabs>
    </Page>
  )
}
