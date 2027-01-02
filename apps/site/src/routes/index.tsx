import { Link, createFileRoute } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"

import { StartPage } from "@/features/guides/components/start-page"
import { publicPage } from "@/lib/seo"
import { siteName } from "@/lib/site"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/")({
  head: () =>
    publicPage({
      path: "/",
      title: `${siteName}: ${m.start_title()}`,
      description: m.start_lead(),
      isTranslated: true,
    }),
  component: Start,
})

function Start() {
  return (
    <StartPage>
      <Link
        to="/examples/projects"
        className={cn(buttonVariants({ variant: "outline" }))}
      >
        {m.start_examples()}
      </Link>
    </StartPage>
  )
}
