import { IconBrandGithub, IconMenu2, IconX } from "@tabler/icons-react"
import { Link, useHydrated, useLocation } from "@tanstack/react-router"
import { Button, buttonVariants } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"
import type { ComponentType, ReactNode } from "react"

import { repository, siteName } from "@/lib/site"
import { m } from "@/paraglide/messages"
import { LanguageSwitch } from "./language-switch"
import { ThemeSwitch } from "./theme-switch"

const GitHubLink = () => (
  <Link
    to={repository}
    aria-label={m.site_github()}
    className={cn(buttonVariants({ variant: "ghost", size: "icon" }))}
  >
    <IconBrandGithub aria-hidden="true" />
  </Link>
)

export function SiteHeader({
  search,
  Menu,
}: {
  search: ReactNode
  Menu: ComponentType<{ onOpen: () => void }>
}) {
  const hydrated = useHydrated()
  const { href } = useLocation()
  const [lastHref, setLastHref] = useState(href)
  const [isOpen, setOpen] = useState(false)
  if (href !== lastHref) {
    setLastHref(href)
    setOpen(false)
  }
  const close = () => {
    setOpen(false)
  }

  return (
    <header className="sticky top-0 z-40 border-b bg-background md:h-16">
      <div className="mx-auto flex min-h-14 max-w-7xl flex-wrap items-center gap-2 px-4 py-2 md:h-full md:flex-nowrap md:py-0">
        <Sheet open={isOpen} onOpenChange={setOpen}>
          <SheetTrigger
            disabled={!hydrated}
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label={m.site_menu()}
                className="-ms-2 md:hidden"
              />
            }
          >
            <IconMenu2 aria-hidden="true" />
          </SheetTrigger>
          <SheetContent side="left" showCloseButton={false} className="gap-0">
            <SheetHeader className="flex-row items-center justify-between border-b">
              <SheetTitle>{m.site_menu()}</SheetTitle>
              <SheetClose
                render={
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={m.site_menu_close()}
                  />
                }
              >
                <IconX aria-hidden="true" />
              </SheetClose>
            </SheetHeader>
            <div className="min-h-0 flex-1 overflow-y-auto">
              <Menu onOpen={close} />
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t p-4">
              <LanguageSwitch />
              <ThemeSwitch />
              <GitHubLink />
            </div>
          </SheetContent>
        </Sheet>
        <Link to="/" className="font-semibold whitespace-nowrap">
          {siteName}
        </Link>
        <Link
          to="/docs/{-$name}"
          params={{ name: undefined }}
          activeOptions={{ exact: true }}
          className="ms-4 hidden text-sm text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground md:inline"
        >
          {m.guides_label()}
        </Link>
        <Link
          to="/examples/projects"
          activeOptions={{ includeSearch: false }}
          className="ms-2 hidden text-sm text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground md:inline"
        >
          {m.examples_label()}
        </Link>
        <div className="ms-auto flex items-center gap-2">
          {search}
          <div className="hidden flex-wrap items-center justify-end gap-2 py-2 md:flex">
            <GitHubLink />
            <LanguageSwitch />
            <ThemeSwitch />
          </div>
        </div>
      </div>
    </header>
  )
}
