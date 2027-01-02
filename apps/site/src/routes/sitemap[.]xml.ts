import { createFileRoute } from "@tanstack/react-router"
import { guides } from "virtual:guides"

import { guidePath } from "@/features/guides/guide-path"
import { siteUrl } from "@/lib/seo"
import { locales } from "@/paraglide/runtime"

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: () => {
        const urls = [
          ...locales.map((locale) => siteUrl("/", locale)),
          ...guides.map(({ name }) => siteUrl(guidePath(name))),
        ].map((url) => `<url><loc>${url}</loc></url>`)
        return new Response(
          `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`,
          { headers: { "Content-Type": "application/xml" } }
        )
      },
    },
  },
})
