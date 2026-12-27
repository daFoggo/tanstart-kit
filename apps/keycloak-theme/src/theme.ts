const KEY = "theme"

const isForced = (value: string | null) => value === "light" || value === "dark"

function stored(theme: string | null) {
  try {
    if (isForced(theme)) sessionStorage.setItem(KEY, theme ?? "")
    if (theme === "system") sessionStorage.removeItem(KEY)
    return sessionStorage.getItem(KEY)
  } catch {
    return theme
  }
}

export function applyTheme(search: string) {
  const theme = stored(new URLSearchParams(search).get("theme"))
  document.documentElement.classList.remove("light", "dark")
  if (theme !== null && isForced(theme)) {
    document.documentElement.classList.add(theme)
  }
}
