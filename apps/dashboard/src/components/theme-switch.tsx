import { ThemeSwitch as SharedThemeSwitch } from "@workspace/core/theme/components/theme-switch"

import { m } from "@/paraglide/messages"

export function ThemeSwitch({ showNames }: { showNames?: boolean }) {
  return (
    <SharedThemeSwitch
      showNames={showNames}
      texts={{
        label: m.theme_label(),
        light: m.theme_light(),
        dark: m.theme_dark(),
        system: m.theme_system(),
        failed: m.theme_failed(),
        offline: m.form_offline(),
      }}
    />
  )
}
