import { useLocation } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { VisuallyHidden } from "@workspace/ui/components/visually-hidden"

const nameOf = (locale: string) =>
  new Intl.DisplayNames(locale, {
    type: "language",
    languageDisplay: "standard",
  }).of(locale)

export function LanguageSwitch<Locale extends string>({
  label,
  locales,
  current,
  localize,
  showNames = false,
}: {
  showNames?: boolean
  label: string
  locales: readonly Locale[]
  current: Locale
  localize: (href: string, options: { locale: Locale }) => string
}) {
  const href = useLocation({
    select: ({ publicHref, searchStr }) =>
      publicHref.replace(/[?#].*/s, "") + searchStr,
  })

  if (locales.length < 2) return null

  return (
    <ButtonGroup aria-label={label} className="flex-wrap">
      {locales.map((locale) => (
        <ButtonLink
          key={locale}
          variant="outline"
          href={localize(href, { locale })}
          lang={locale}
          hrefLang={locale}
          aria-current={locale === current || undefined}
        >
          {showNames ? (
            nameOf(locale)
          ) : (
            <>
              {locale.toUpperCase()}
              <VisuallyHidden>{nameOf(locale)}</VisuallyHidden>
            </>
          )}
        </ButtonLink>
      ))}
    </ButtonGroup>
  )
}
