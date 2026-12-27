import { useHydrated } from "@tanstack/react-router"
import { DocumentTitle } from "@workspace/ui/components/document-title"
import { PageTitle } from "@workspace/ui/components/page"
import { useCallback, useState } from "react"

export function ErrorHeading({
  cause,
  children,
}: {
  cause: unknown
  children: string
}) {
  const hydrated = useHydrated()
  const [sentByServer] = useState(hydrated ? undefined : { cause })
  const focusNewError = useCallback(
    (heading: HTMLHeadingElement | null) => {
      if (sentByServer?.cause === cause) return
      if (navigator.userActivation.hasBeenActive) heading?.focus()
    },
    [cause, sentByServer]
  )
  return (
    <>
      <DocumentTitle>{children}</DocumentTitle>
      <PageTitle ref={focusNewError} tabIndex={-1}>
        {children}
      </PageTitle>
    </>
  )
}
