import { createFileRoute } from "@tanstack/react-router"
import { createBrowserErrorHandler } from "@workspace/core/request/browser-errors"

const receiveBrowserError = createBrowserErrorHandler(
  "dashboard-browser-errors"
)

export const Route = createFileRoute("/api/browser-errors")({
  server: {
    handlers: { POST: ({ request }) => receiveBrowserError(request) },
  },
})
