import { useHydrated, useLocation } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { ButtonGroup } from "@workspace/ui/components/button-group"
import { cn } from "@workspace/ui/lib/utils"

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
  const hydrated = useHydrated()
  const href = useLocation({
    select: ({ publicHref, searchStr, hash }) =>
      publicHref.replace(/[?#].*/s, "") +
      searchStr +
      (hydrated && hash ? `#${hash}` : ""),
  })

  if (locales.length < 2) return null

  return (
    <ButtonGroup aria-label={label}>
      {locales.map((locale) => (
        <a
          key={locale}
          data-slot="button"
          className={cn(
            buttonVariants({ variant: "outline" }),
            locale === current && "bg-muted"
          )}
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
              <span className="sr-only">{nameOf(locale)}</span>
            </>
          )}
        </a>
      ))}
    </ButtonGroup>
  )
}
