import { useHydrated } from "@tanstack/react-router"
import { PageTitle } from "@workspace/ui/custom/page"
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
      <title>{children}</title>
      <PageTitle ref={focusNewError}>{children}</PageTitle>
    </>
  )
}
