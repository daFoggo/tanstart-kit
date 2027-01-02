import { useHydrated } from "@tanstack/react-router"
import { PageTitle } from "@workspace/ui/custom/page"
import { useCallback, useState } from "react"
import type { ReactNode } from "react"

export function PageName({
  className,
  children,
}: {
  className?: string
  children: string
}) {
  const hydrated = useHydrated()
  const [cameByLink] = useState(hydrated)
  const focusNewPage = useCallback(
    (heading: HTMLHeadingElement | null) => {
      if (cameByLink) heading?.focus({ preventScroll: true })
    },
    [cameByLink]
  )

  return (
    <PageTitle ref={focusNewPage} className={className}>
      {children}
    </PageTitle>
  )
}

export function PageHeading({
  title,
  lead,
  children,
}: {
  title: string
  lead?: string
  children?: ReactNode
}) {
  return (
    <div className="flex min-h-8 flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 flex-col gap-1">
        <PageName className="text-2xl font-semibold tracking-tight">
          {title}
        </PageName>
        {lead && <p className="text-sm text-muted-foreground">{lead}</p>}
      </div>
      {children}
    </div>
  )
}
