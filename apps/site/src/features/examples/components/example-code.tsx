import { IconBrandGithub } from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { cn } from "@workspace/ui/lib/utils"

import { ColoredCode } from "@/components/code"
import { repository } from "@/lib/site"
import { m } from "@/paraglide/messages"
import { sourcesQuery } from "../queries"
import type { ExampleName } from "../types"

export function ExampleCode({ name }: { name: ExampleName }) {
  const { data: sources, isError, refetch } = useQuery(sourcesQuery(name))

  if (isError) {
    return (
      <div className="flex flex-col items-start gap-3">
        <FailureAlert>{m.examples_code_failed()}</FailureAlert>
        <Button variant="outline" onClick={() => void refetch()}>
          {m.error_retry()}
        </Button>
      </div>
    )
  }
  if (!sources) {
    return (
      <output className="block">
        <span className="sr-only">{m.examples_loading()}</span>
        <Skeleton className="h-96 w-full" />
      </output>
    )
  }
  return (
    <Tabs
      orientation="vertical"
      defaultValue={sources[0]?.path}
      className="grid items-start gap-4 lg:grid-cols-[14rem_minmax(0,1fr)]"
    >
      <div className="max-h-44 overflow-y-auto rounded-lg bg-muted lg:sticky lg:top-20 lg:max-h-[calc(100svh-6rem)]">
        <TabsList lang="en" aria-label={m.examples_files()} className="w-full">
          {sources.map(({ path }) => (
            <TabsTrigger key={path} value={path} className="py-1">
              {path.split("/").at(-1)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {sources.map(({ path, text, lines }) => (
        <TabsContent
          key={path}
          value={path}
          className="flex min-w-0 flex-col gap-2"
        >
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p
              lang="en"
              className="min-w-0 text-sm wrap-anywhere text-muted-foreground"
            >
              {path}
            </p>
            <a
              href={`${repository}/blob/main/${path}`}
              aria-label={m.examples_github({ path })}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-sm" })
              )}
            >
              <IconBrandGithub aria-hidden="true" />
            </a>
          </div>
          <ColoredCode text={text} lines={lines} />
        </TabsContent>
      ))}
    </Tabs>
  )
}
