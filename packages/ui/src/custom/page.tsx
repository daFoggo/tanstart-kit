import * as React from "react"
import { cn } from "cn"

function Page({ className, ...props }: React.ComponentProps<"main">) {
  return (
    <main
      id="content"
      tabIndex={-1}
      data-slot="page"
      className={cn(
        "flex w-full min-w-0 flex-1 flex-col gap-4 p-4 outline-none",
        className
      )}
      {...props}
    />
  )
}

function PageTitle({
  className,
  children,
  ...props
}: React.ComponentProps<"h1">) {
  return (
    <h1
      data-slot="page-title"
      tabIndex={-1}
      className={cn("min-w-0 wrap-anywhere outline-none", className)}
      {...props}
    >
      {children}
    </h1>
  )
}

function PageProgress({ label }: { label: string }) {
  return (
    <output
      data-slot="page-progress"
      className="fixed inset-x-0 top-0 z-50 block h-0.5 animate-in delay-300 fill-mode-both fade-in"
    >
      <span className="block h-full bg-primary motion-safe:animate-pulse" />
      <span className="sr-only">{label}</span>
    </output>
  )
}

function SkipLink({ children }: { children: React.ReactNode }) {
  return (
    <a
      data-slot="skip-link"
      href="#content"
      onClick={(event) => {
        // why: the browser's own jump adds a history entry that the router cannot place, https://html.spec.whatwg.org/multipage/browsing-the-web.html#navigate-fragid
        event.preventDefault()
        const content = document.getElementById("content")
        content?.scrollIntoView()
        content?.focus({ preventScroll: true })
      }}
      className="sr-only rounded-lg bg-popover text-sm font-medium text-popover-foreground ring-2 ring-ring focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2"
    >
      {children}
    </a>
  )
}

export { Page, PageProgress, PageTitle, SkipLink }
