import * as React from "react"
import { cn } from "cn"

function Page({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"main"> & { size?: "default" | "sm" | "md" }) {
  return (
    <main
      id="content"
      tabIndex={-1}
      data-slot="page"
      data-size={size}
      className={cn(
        "mx-auto flex w-full max-w-4xl flex-col gap-6 p-4 outline-none data-[size=md]:my-auto data-[size=md]:max-w-lg data-[size=md]:gap-2 data-[size=sm]:mt-[18svh] data-[size=sm]:max-w-sm md:p-6",
        className
      )}
      {...props}
    />
  )
}

function PageHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-header"
      className={cn(
        "flex min-h-8 flex-wrap items-center justify-between gap-4",
        className
      )}
      {...props}
    />
  )
}

function PageIntro({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-intro"
      className={cn(
        "flex min-w-0 flex-col gap-1 group-data-[size=lg]/frame:gap-2",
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
      className={cn(
        "min-w-0 font-heading text-xl leading-8 font-semibold tracking-tight text-balance wrap-anywhere outline-none sm:group-data-[size=lg]/frame:text-3xl sm:group-data-[size=lg]/frame:leading-9",
        className
      )}
      {...props}
    >
      {children}
    </h1>
  )
}

function PageDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="page-description"
      className={cn(
        "max-w-prose text-sm text-pretty wrap-anywhere text-muted-foreground group-data-[size=lg]/frame:text-base",
        className
      )}
      {...props}
    />
  )
}

function PageCode({ children }: { children: string }) {
  return <code className="block text-xs">{children}</code>
}

function PageActions({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="page-actions"
      className={cn("flex flex-wrap items-center gap-2", className)}
      {...props}
    />
  )
}

function PageProgress({ label }: { label: string }) {
  return (
    <output
      data-slot="page-progress"
      className="fixed inset-x-0 top-0 z-50 block h-0.5 animate-in overflow-hidden delay-300 fill-mode-both fade-in"
    >
      <span className="block h-full w-1/3 animate-page-progress bg-primary motion-reduce:w-full motion-reduce:animate-none" />
      <span className="sr-only">{label}</span>
    </output>
  )
}

function SkipLink({ className, children }: React.ComponentProps<"a">) {
  return (
    <a
      data-slot="skip-link"
      href="#content"
      onClick={(event) => {
        // The browser's own jump adds a history entry that the router cannot place.
        event.preventDefault()
        const content = document.getElementById("content")
        content?.scrollIntoView()
        content?.focus({ preventScroll: true })
      }}
      className={cn(
        "sr-only rounded-lg bg-popover text-sm font-medium text-popover-foreground ring-2 ring-ring focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:px-3 focus:py-2",
        className
      )}
    >
      {children}
    </a>
  )
}

export {
  Page,
  PageActions,
  PageCode,
  PageDescription,
  PageHeader,
  PageIntro,
  PageProgress,
  PageTitle,
  SkipLink,
}
