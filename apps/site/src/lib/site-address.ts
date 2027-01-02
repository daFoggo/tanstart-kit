export function siteAddress(env: Record<string, string | undefined>) {
  if (!env.VERCEL) return `http://localhost:${env.PORT || 3002}`
  const domain =
    env.VERCEL_ENV === "production"
      ? env.VERCEL_PROJECT_PRODUCTION_URL
      : env.VERCEL_BRANCH_URL || env.VERCEL_URL
  if (!domain) {
    throw new Error(
      "Vercel gives this site no address. Turn on its System Environment Variables in the settings of the project."
    )
  }
  return `https://${domain}`
}
