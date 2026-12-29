import * as React from "react"

// why: the opposite of Tailwind's `md`, in the same unit, so the script and the styles agree at every text size, https://tailwindcss.com/docs/responsive-design
const MOBILE_QUERY = "(width < 48rem)"

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(MOBILE_QUERY)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

export function useIsMobile() {
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(MOBILE_QUERY).matches,
    () => false
  )
}
