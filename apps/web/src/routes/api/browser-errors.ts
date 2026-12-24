import { createFileRoute } from "@tanstack/react-router"

import { receiveBrowserError } from "@/lib/browser-errors.server"

export const Route = createFileRoute("/api/browser-errors")({
  server: {
    handlers: { POST: ({ request }) => receiveBrowserError(request) },
  },
})
