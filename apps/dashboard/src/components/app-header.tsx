import { Link, useHydrated, useMatchRoute } from "@tanstack/react-router"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Separator } from "@workspace/ui/components/separator"
import { SidebarToggle } from "@workspace/ui/custom/responsive-sidebar"

import { menuFor } from "@/lib/menu"
import { m } from "@/paraglide/messages"

export function AppHeader({ roles }: { roles: string[] }) {
  const hydrated = useHydrated()
  const matchRoute = useMatchRoute()
  const isHome = matchRoute({ to: "/" }) !== false
  const page = menuFor(roles).findLast(
    ({ link }) =>
      link.to !== "/" && matchRoute({ to: link.to, fuzzy: true }) !== false
  )
  const isNested = page && matchRoute({ to: page.link.to }) === false

  return (
    <header className="flex min-h-12 shrink-0 items-center gap-2 px-4">
      <SidebarToggle
        label={m.nav_toggle()}
        disabled={!hydrated}
        className="-ml-1"
      />
      <Separator
        orientation="vertical"
        className="mr-2 data-vertical:h-4 data-vertical:self-auto"
      />
      <Breadcrumb aria-label={m.breadcrumb_label()}>
        <BreadcrumbList>
          <BreadcrumbItem>
            {isHome ? (
              <BreadcrumbPage>{m.home_title()}</BreadcrumbPage>
            ) : (
              <BreadcrumbLink render={<Link to="/" />}>
                {m.home_title()}
              </BreadcrumbLink>
            )}
          </BreadcrumbItem>
          {page && (
            <>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                {isNested ? (
                  <BreadcrumbLink render={<Link to={page.link.to} />}>
                    {page.title()}
                  </BreadcrumbLink>
                ) : (
                  <BreadcrumbPage>{page.title()}</BreadcrumbPage>
                )}
              </BreadcrumbItem>
            </>
          )}
        </BreadcrumbList>
      </Breadcrumb>
    </header>
  )
}
