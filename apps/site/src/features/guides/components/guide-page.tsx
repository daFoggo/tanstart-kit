import { IconArrowLeft, IconArrowRight } from "@tabler/icons-react"
import { useHydrated, useLocation } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { Page } from "@workspace/ui/custom/page"
import { cn } from "@workspace/ui/lib/utils"
import { useCallback, useState } from "react"
import { guides } from "virtual:guides"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"
import { inOrder } from "../groups"
import type { Guide } from "../types"
import { Contents } from "./contents"
import { GuideBody } from "./guide-body"
import { GuideLink } from "./guide-link"

const neighbour = (name: string, step: 1 | -1) => {
  const next = inOrder[inOrder.indexOf(name) + step]
  return guides.find((guide) => guide.name === next)
}

export function GuidePage({ guide }: { guide: Guide }) {
  const hash = useLocation({ select: (location) => location.hash })
  const hydrated = useHydrated()
  const [cameByLink] = useState(hydrated)
  const focusTarget = useCallback(
    (main: HTMLElement | null) => {
      const title = cameByLink ? main?.querySelector("h1") : undefined
      const target = hash ? document.getElementById(hash) : title
      target?.focus({ preventScroll: true })
    },
    [hash, cameByLink]
  )
  const { name, title, description, contents, body } = guide
  const previous = neighbour(name, -1)
  const next = neighbour(name, 1)

  return (
    <>
      <Page
        ref={focusTarget}
        className="mx-auto max-w-2xl gap-8 px-4 py-8 md:px-8 md:py-10"
      >
        <article
          lang="en"
          className="flex min-w-0 flex-col gap-5 leading-7 wrap-break-word"
        >
          <header className="flex flex-col gap-2">
            <h1
              tabIndex={-1}
              className="scroll-mt-40 font-heading text-3xl font-semibold tracking-tight text-balance outline-none"
            >
              {title}
            </h1>
            {name !== "README" && (
              <p className="text-lg text-pretty text-muted-foreground">
                {description}
              </p>
            )}
          </header>
          {contents.length > 1 && (
            <details className="rounded-lg border px-4 py-2 text-sm xl:hidden">
              <summary
                lang={getLocale()}
                className="cursor-pointer font-medium"
              >
                {m.guides_contents()}
              </summary>
              <nav
                lang={getLocale()}
                aria-label={m.guides_contents()}
                className="py-2"
              >
                <Contents name={name} contents={contents} />
              </nav>
            </details>
          )}
          <GuideBody body={body} />
        </article>
        <nav
          aria-label={m.guides_neighbours()}
          className="flex flex-wrap justify-between gap-2 border-t pt-6"
        >
          {previous && (
            <GuideLink
              name={previous.name}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "h-auto min-h-8 max-w-full shrink whitespace-normal"
              )}
            >
              <IconArrowLeft data-icon="inline-start" aria-hidden="true" />
              <span className="sr-only">{m.guides_previous()}</span>
              <span lang="en" className="min-w-0 wrap-break-word">
                {previous.title}
              </span>
            </GuideLink>
          )}
          {next && (
            <GuideLink
              name={next.name}
              className={cn(
                buttonVariants({ variant: "outline" }),
                "ms-auto h-auto min-h-8 max-w-full shrink whitespace-normal"
              )}
            >
              <span className="sr-only">{m.guides_next()}</span>
              <span lang="en" className="min-w-0 wrap-break-word">
                {next.title}
              </span>
              <IconArrowRight data-icon="inline-end" aria-hidden="true" />
            </GuideLink>
          )}
        </nav>
      </Page>
      {contents.length > 1 && (
        <nav
          aria-label={m.guides_contents()}
          className="sticky top-16 no-scrollbar hidden max-h-[calc(100svh-4rem)] w-60 shrink-0 scroll-fade flex-col gap-3 self-start overflow-y-auto overscroll-none px-4 py-10 xl:flex"
        >
          <p className="text-sm font-medium">{m.guides_contents()}</p>
          <Contents name={name} contents={contents} />
        </nav>
      )}
    </>
  )
}
