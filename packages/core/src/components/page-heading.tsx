import { useHydrated } from "@tanstack/react-router"
import {
  PageDescription,
  PageHeader,
  PageIntro,
  PageTitle,
} from "@workspace/ui/components/page"
import { useCallback, useState } from "react"
import type { ReactNode } from "react"

export function PageHeading({
  title,
  lead,
  children,
}: {
  title: string
  lead?: string
  children?: ReactNode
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
    <PageHeader>
      <PageIntro>
        <PageTitle ref={focusNewPage}>{title}</PageTitle>
        {lead && <PageDescription>{lead}</PageDescription>}
      </PageIntro>
      {children}
    </PageHeader>
  )
}
