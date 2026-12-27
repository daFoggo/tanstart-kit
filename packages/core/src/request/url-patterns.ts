const origin = ":protocol://:domain(.*)::port?"

const under = (base: string) => ({
  pattern: `${origin}${base}/:path(.*)?`,
  localized: [
    ["vi", `${origin}${base}/vi/:path(.*)?`],
    ["en", `${origin}${base}/:path(.*)?`],
  ] satisfies [string, string][],
})

export const urlPatterns = [under("/dashboard"), under("")]
