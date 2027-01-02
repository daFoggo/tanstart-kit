import { Outlet, createFileRoute } from "@tanstack/react-router"

import { SiteSidebar } from "./-site-nav"

export const Route = createFileRoute("/examples")({ component: Examples })

function Examples() {
  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1">
      <SiteSidebar />
      <Outlet />
    </div>
  )
}
