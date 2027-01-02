import { createFileRoute, redirect } from "@tanstack/react-router"

import { signInSample } from "@/features/sample/server"

export const Route = createFileRoute("/login")({
  validateSearch: (search: { redirect?: string; error?: string }) => search,
  beforeLoad: ({ location }) => {
    throw redirect({ href: location.publicHref, reloadDocument: true })
  },
  server: {
    handlers: { GET: ({ request }) => signInSample(request) },
  },
})
