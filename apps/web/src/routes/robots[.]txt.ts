import { createFileRoute } from "@tanstack/react-router"

import { siteUrl } from "@/lib/seo"

export const Route = createFileRoute("/robots.txt")({
  server: {
    handlers: {
      // why: nothing is blocked, a crawler must open a page to see its noindex
      GET: () =>
        new Response(
          `User-agent: *\nDisallow:\n\nSitemap: ${siteUrl("/sitemap.xml")}\n`
        ),
    },
  },
})
