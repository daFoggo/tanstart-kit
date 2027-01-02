import { IconBrandGithub } from "@tabler/icons-react"
import { useQuery } from "@tanstack/react-query"
import { isFileMissing } from "@workspace/core/errors/missing-file"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { cn } from "@workspace/ui/lib/utils"
import { useRef } from "react"
import type { KeyboardEvent } from "react"

import { ColoredCode } from "@/components/code"
import { repository } from "@/lib/site"
import { m } from "@/paraglide/messages"
import { sourcesQuery } from "../queries"
import type { ExampleName } from "../types"

// why: the stock tabs keep `orientation` to themselves, so Base UI listens for Left and Right only, https://base-ui.com/react/components/tabs#root
function moveFocus(event: KeyboardEvent) {
  const tab = document.activeElement
  const next = {
    ArrowDown: tab?.nextElementSibling ?? tab?.parentElement?.firstElementChild,
    ArrowUp:
      tab?.previousElementSibling ?? tab?.parentElement?.lastElementChild,
  }[event.key]
  if (!(next instanceof HTMLElement)) return
  event.preventDefault()
  next.focus()
}

export function ExampleCode({ name }: { name: ExampleName }) {
  const {
    data: sources,
    errorUpdateCount,
    isFetching,
    refetch,
  } = useQuery(sourcesQuery(name))
  const askedAgain = useRef(false)
  const failure = useRef<HTMLDivElement>(null)
  const tryAgain = async () => {
    askedAgain.current = true
    const { error } = await refetch()
    if (failure.current && isFileMissing(error)) location.reload()
  }

  if (!sources && errorUpdateCount > 0) {
    return (
      <div ref={failure} className="flex flex-col items-start gap-3">
        <FailureAlert key={errorUpdateCount}>
          {m.examples_code_failed()}
        </FailureAlert>
        <Button
          variant="outline"
          disabled={isFetching}
          focusableWhenDisabled={isFetching}
          onClick={() => void tryAgain()}
        >
          {isFetching && (
            <Spinner aria-hidden="true" data-icon="inline-start" />
          )}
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
        <TabsList
          aria-label={m.examples_files()}
          aria-orientation="vertical"
          className="w-full"
          onKeyDown={moveFocus}
        >
          {sources.map(({ path }, index) => (
            <TabsTrigger
              key={path}
              value={path}
              lang="en"
              ref={(tab: HTMLElement | null) => {
                if (index > 0 || !tab || !askedAgain.current) return
                askedAgain.current = false
                if (document.activeElement === document.body) tab.focus()
              }}
              className="py-1 text-start wrap-anywhere whitespace-normal"
            >
              {path.split("/").at(-1)}
            </TabsTrigger>
          ))}
        </TabsList>
      </div>
      {sources.map(({ path, text, lines }) => (
        <TabsContent
          key={path}
          value={path}
          className="flex min-w-0 flex-col gap-2 rounded-lg focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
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
