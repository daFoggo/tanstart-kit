import { Outlet, createFileRoute } from "@tanstack/react-router"

import { GuideNav } from "@/features/guides/components/guide-nav"

export const Route = createFileRoute("/docs")({ component: Docs })

function Docs() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1">
      <div className="sticky top-14 hidden h-[calc(100svh-3.5rem)] w-60 shrink-0 overflow-y-auto border-e py-6 pe-2 md:block lg:w-64">
        <GuideNav />
      </div>
      <Outlet />
    </div>
  )
}
