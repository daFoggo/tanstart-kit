import { createFileRoute } from "@tanstack/react-router"

export const Route = createFileRoute("/api/session")({
  server: {
    handlers: {
      GET: () =>
        new Response(null, {
          status: 204,
          headers: { "Cache-Control": "private, no-store" },
        }),
    },
  },
})
