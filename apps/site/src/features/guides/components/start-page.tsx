import { buttonVariants } from "@workspace/ui/components/button"
import { CodeBlockLine } from "@workspace/ui/components/code-block"
import { Page } from "@workspace/ui/custom/page"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { Code } from "@/components/code"
import { repository, siteName } from "@/lib/site"
import { m } from "@/paraglide/messages"
import { GuideLink } from "./guide-link"

const commands = [
  "git init my-app",
  "cd my-app",
  `git remote add kit ${repository}.git`,
  "git fetch --no-tags kit main",
  "git checkout kit/main -- . ':!docs/sdlc/2*'",
  "pnpm install",
  "pnpm reset-project --force",
]

const contents = [
  {
    name: "apps",
    title: () => m.start_apps(),
    text: () => m.start_apps_text(),
  },
  {
    name: "auth",
    title: () => m.start_auth(),
    text: () => m.start_auth_text(),
  },
  {
    name: "data",
    title: () => m.start_data(),
    text: () => m.start_data_text(),
  },
  { name: "ui", title: () => m.start_ui(), text: () => m.start_ui_text() },
  {
    name: "language-and-search",
    title: () => m.start_language(),
    text: () => m.start_language_text(),
  },
  {
    name: "testing",
    title: () => m.start_checks(),
    text: () => m.start_checks_text(),
  },
]

export function StartPage({ children }: { children: ReactNode }) {
  return (
    <Page className="mx-auto max-w-7xl gap-12 px-4 py-10 md:gap-16 md:px-4 md:py-20">
      <div className="grid items-center gap-8 lg:grid-cols-2 lg:gap-16">
        <div className="flex min-w-0 flex-col gap-4">
          <h1 className="font-heading text-3xl font-semibold tracking-tight wrap-break-word sm:text-4xl">
            {siteName}
          </h1>
          <p className="max-w-prose text-lg text-pretty text-muted-foreground">
            {m.start_lead()}
          </p>
          <div className="flex flex-wrap gap-2">
            <GuideLink name="start-a-project" className={cn(buttonVariants())}>
              {m.start_project()}
            </GuideLink>
            <GuideLink
              name="README"
              className={cn(buttonVariants({ variant: "outline" }))}
            >
              {m.start_guides()}
            </GuideLink>
            {children}
          </div>
        </div>
        <section
          aria-labelledby="commands"
          className="flex min-w-0 flex-col gap-3"
        >
          <h2 id="commands" className="font-medium">
            {m.start_commands()}
          </h2>
          <Code text={commands.join("\n")}>
            {commands.map((line) => (
              <CodeBlockLine key={line}>{line}</CodeBlockLine>
            ))}
          </Code>
          <p className="text-sm text-pretty text-muted-foreground">
            {m.start_commands_text()}
          </p>
        </section>
      </div>
      <section aria-labelledby="contents" className="flex flex-col gap-6">
        <h2
          id="contents"
          className="font-heading text-2xl font-semibold tracking-tight"
        >
          {m.start_contents()}
        </h2>
        <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
          {contents.map(({ name, title, text }) => (
            <li key={name} className="flex flex-col gap-1 border-t pt-4">
              <h3>
                <GuideLink
                  name={name}
                  className="font-medium underline-offset-4 hover:underline"
                >
                  {title()}
                </GuideLink>
              </h3>
              <p className="text-sm text-pretty text-muted-foreground">
                {text()}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </Page>
  )
}
