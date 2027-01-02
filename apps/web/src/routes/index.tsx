import { useQuery } from "@tanstack/react-query"
import { Link, createFileRoute } from "@tanstack/react-router"
import { PageName } from "@workspace/core/components/page-heading"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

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
    <EntryPage>
      <div className="flex max-w-md flex-col items-center gap-2 text-center text-balance">
        <PageName className="text-2xl font-semibold tracking-tight sm:text-3xl">
          {env.VITE_APP_TITLE}
        </PageName>
        <p className="wrap-anywhere text-muted-foreground">
          {user ? m.home_user({ name: user.name }) : m.home_description()}
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        {!user && (
          <Link to="/login" className={buttonVariants()}>
            {m.login_title()}
          </Link>
        )}
        {user && hasDashboard && (
          <a
            href={localizeHref("/dashboard")}
            className={cn(
              buttonVariants(),
              "h-auto min-h-8 shrink py-1 text-center whitespace-normal"
            )}
          >
            {m.home_dashboard()}
          </a>
        )}
        {user && (
          <SignOutButton variant={hasDashboard ? "outline" : "default"} />
        )}
      </div>
    </EntryPage>
  )
}
