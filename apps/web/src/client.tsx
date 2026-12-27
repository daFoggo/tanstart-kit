import { StartClient } from "@tanstack/react-start/client"
import { StrictMode, startTransition } from "react"
import { hydrateRoot } from "react-dom/client"

import { reportError } from "@workspace/core/errors/report-error"

addEventListener("error", ({ error }) => {
  reportError(error)
})
addEventListener("unhandledrejection", ({ reason }) => {
  reportError(reason)
})

startTransition(() => {
  hydrateRoot(
    document,
    <StrictMode>
      <StartClient />
    </StrictMode>,
    {
      onCaughtError: (error) => {
        console.error(error)
        reportError(error)
      },
    }
  )
})
