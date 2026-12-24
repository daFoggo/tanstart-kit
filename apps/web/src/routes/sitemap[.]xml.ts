import { createFileRoute } from "@tanstack/react-router"

import { siteUrl } from "@/lib/seo"
import { locales } from "@/paraglide/runtime"

const paths = ["/"]

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const urls = paths.flatMap((path) =>
          locales.map(
            (locale) => `<url><loc>${siteUrl(path, locale)}</loc></url>`
          )
        )
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`,
          { headers: { "Content-Type": "application/xml" } }
        )
      },
    },
  },
})
