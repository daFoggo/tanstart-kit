import { StartClient } from "@tanstack/react-start/client"
import { reportError } from "@workspace/core/errors/report-error"
import { StrictMode, startTransition } from "react"
import { hydrateRoot } from "react-dom/client"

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
