import {
  baseLocale,
  getLocale,
  getUrlOrigin,
  locales,
  localizeUrl,
} from "@/paraglide/runtime"
import type { Locale } from "@/paraglide/runtime"

// why: server.ts sets this origin from APP_URL, so the request's host cannot change it
export const siteUrl = (path: string, locale: Locale = baseLocale) =>
  localizeUrl(new URL(path, getUrlOrigin()), { locale }).href

export function publicPage({
  path,
  title,
  description,
}: {
  path: `/${string}`
  title: string
  description: string
}) {
  const locale = getLocale()
  const url = siteUrl(path, locale)
  return {
    meta: [
      { title },
      { name: "description", content: description },
      { name: "robots", content: "index, follow" },
      { property: "og:title", content: title },
      { property: "og:description", content: description },
      { property: "og:url", content: url },
      { property: "og:locale", content: locale },
      { property: "og:type", content: "website" },
    ],
    links: [
      { rel: "canonical", href: url },
      ...locales.map((language) => ({
        rel: "alternate",
        hrefLang: language,
        href: siteUrl(path, language),
      })),
      { rel: "alternate", hrefLang: "x-default", href: siteUrl(path) },
    ],
  }
}
