import * as React from "react"
import { IconLayoutSidebar, IconX } from "@tabler/icons-react"

import { Button } from "@workspace/ui/components/button"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetTitle,
} from "@workspace/ui/components/sheet"
import { Sidebar, useSidebar } from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"

// why: the opposite of Tailwind's `md`, in the same unit. The stock sidebar asks for 768 px, so with large text its styles hide it and its button opens nothing, https://tailwindcss.com/docs/responsive-design
const NARROW = "(width < 48rem)"

const subscribe = (onChange: () => void) => {
  const query = window.matchMedia(NARROW)
  query.addEventListener("change", onChange)
  return () => query.removeEventListener("change", onChange)
}

function useIsNarrow() {
  const { isMobile } = useSidebar()
  const isNarrow = React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia(NARROW).matches,
    () => false
  )
  return isNarrow || isMobile
}

function ResponsiveSidebar({
  label,
  closeLabel,
  children,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  label: string
  closeLabel: string
}) {
  const { openMobile, setOpenMobile } = useSidebar()
  const isNarrow = useIsNarrow()

  if (!isNarrow) return <Sidebar {...props}>{children}</Sidebar>

  return (
    <Sheet open={openMobile} onOpenChange={setOpenMobile}>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="max-w-full gap-0 bg-sidebar text-sidebar-foreground data-[side=left]:w-72"
      >
        <SheetTitle className="sr-only">{label}</SheetTitle>
        {children}
        <SheetClose
          aria-label={closeLabel}
          render={
            <Button
              variant="ghost"
              size="icon-sm"
              className="absolute top-2.5 right-2"
            />
          }
        >
          <IconX aria-hidden="true" />
        </SheetClose>
      </SheetContent>
    </Sheet>
  )
}

// shortcut: with large text Ctrl+B does not open the sheet, because that key belongs to the stock provider; drop this file when shadcn measures in rem
function SidebarToggle({
  label,
  className,
  ...props
}: Omit<React.ComponentProps<typeof Button>, "children" | "onClick"> & {
  label: string
}) {
  const { open, openMobile, setOpenMobile, toggleSidebar } = useSidebar()
  const isNarrow = useIsNarrow()

  return (
    <Button
      data-slot="sidebar-trigger"
      variant="ghost"
      size="icon-sm"
      aria-label={label}
      aria-expanded={isNarrow ? openMobile : open}
      className={cn("aria-expanded:not-hover:bg-transparent", className)}
      onClick={() => {
        if (isNarrow) setOpenMobile(!openMobile)
        else toggleSidebar()
      }}
      {...props}
    >
      <IconLayoutSidebar aria-hidden="true" />
    </Button>
  )
}

export { ResponsiveSidebar, SidebarToggle, useIsNarrow }
