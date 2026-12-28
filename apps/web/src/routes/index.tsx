import { useQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"

import { EntryPage } from "@/components/entry-page"
import { env } from "@/env"
import { SignOutButton } from "@/features/auth/components/sign-out-button"
import { currentUserQuery } from "@/features/auth/queries"
import { hasDashboard } from "@/lib/dashboard"
import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"

export const Route = createFileRoute("/")({
  loader: async ({ context }) => {
    await context.queryClient.query(currentUserQuery).catch(() => null)
  },
  headers: () => ({ "Cache-Control": "private, no-store" }),
  head: () =>
    publicPage({
      path: "/",
      title: env.VITE_APP_TITLE,
      description: m.home_description(),
    }),
  component: Landing,
})

function Landing() {
  const { data: user } = useQuery(currentUserQuery)

  return (
    <EntryPage
      title={env.VITE_APP_TITLE}
      lead={user ? m.home_user({ name: user.name }) : m.home_description()}
    >
      <div className="flex flex-col gap-2">
        {!user && (
          <ButtonLink render={<Link to="/login" />}>
            {m.login_title()}
          </ButtonLink>
        )}
        {user && hasDashboard && (
          <ButtonLink size="wrap" href={localizeHref("/dashboard")}>
            {m.home_dashboard()}
          </ButtonLink>
        )}
        {user && <SignOutButton variant={hasDashboard ? "ghost" : "default"} />}
      </div>
    </EntryPage>
  )
}
