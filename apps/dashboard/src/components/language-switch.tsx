import { LanguageSwitch as SharedLanguageSwitch } from "@workspace/core/components/language-switch"

import { m } from "@/paraglide/messages"
import { getLocale, locales, localizeHref } from "@/paraglide/runtime"

export function LanguageSwitch({ showNames }: { showNames?: boolean }) {
  return (
    <SharedLanguageSwitch
      showNames={showNames}
      label={m.language_label()}
      locales={locales}
      current={getLocale()}
      localize={localizeHref}
    />
  )
}
