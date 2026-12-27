import { createFileRoute, notFound } from "@tanstack/react-router"

export const Route = createFileRoute("/_authed/$")({
  loader: () => {
    throw notFound()
  },
})
