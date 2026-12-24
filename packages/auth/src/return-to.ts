const BASE = "http://base.invalid"

/** A path on this site, or "/": the value comes from the URL, so anyone can set it. */
export function safeReturnTo(value: string): string {
  if (!value.startsWith("/")) return "/"
  const url = URL.parse(value, BASE)
  if (url?.origin !== BASE) return "/"
  const path = url.pathname + url.search + url.hash
  return path.startsWith("//") ? "/" : path // "/.//host" normalizes to "//host"
}
