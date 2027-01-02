import {
  baseLocale,
  getLocale,
  getUrlOrigin,
  locales,
  localizeUrl,
} from "@/paraglide/runtime"
import type { Locale } from "@/paraglide/runtime"

export const siteUrl = (path: string, locale: Locale = baseLocale) =>
  localizeUrl(new URL(path, getUrlOrigin()), { locale }).href

export function publicPage({
  path,
  title,
  description,
  isTranslated,
}: {
  path: string
  title: string
  description: string
  isTranslated: boolean
}) {
  // why: a page whose main content is not translated is a duplicate, so its canonical is the English one and it has no hreflang, https://developers.google.com/search/docs/specialty/international/localized-versions
  const locale = isTranslated ? getLocale() : baseLocale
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
      ...(isTranslated
        ? [
            ...locales.map((language) => ({
              rel: "alternate",
              hrefLang: language,
              href: siteUrl(path, language),
            })),
            { rel: "alternate", hrefLang: "x-default", href: siteUrl(path) },
          ]
        : []),
    ],
  }
}
