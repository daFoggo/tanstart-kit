import { useLocation } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"
import { getLocale, locales, localizeHref } from "@/paraglide/runtime"

export function LanguageSwitch() {
  const href = useLocation({ select: (l) => l.pathname + l.searchStr })
  const current = getLocale()

  return (
    <nav aria-label={m.language_label()} className="flex gap-2">
      {locales.map((locale) => (
        // why: not a <Link>, a page load gives every text and <html> the new language
        <a
          key={locale}
          href={localizeHref(href, { locale })}
          lang={locale}
          hrefLang={locale}
          aria-current={locale === current ? "true" : undefined}
          className="underline-offset-4 aria-[current=true]:underline"
        >
          {new Intl.DisplayNames(locale, {
            type: "language",
            languageDisplay: "standard",
          }).of(locale)}
        </a>
      ))}
    </nav>
  )
}
