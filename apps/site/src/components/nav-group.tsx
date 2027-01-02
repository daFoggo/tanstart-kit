import { buttonVariants } from "@workspace/ui/components/button"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

export const navLink = (isCurrent: boolean) =>
  cn(
    buttonVariants({ variant: "ghost" }),
    "h-auto min-h-8 w-full justify-start px-2 py-1 whitespace-normal",
    isCurrent ? "bg-muted" : "font-normal text-muted-foreground"
  )

export function NavGroup({
  label,
  children,
}: {
  label: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1">
      <p className="px-2 text-xs font-medium text-muted-foreground">{label}</p>
      <ul aria-label={label} className="flex flex-col gap-0.5">
        {children}
      </ul>
    </div>
  )
}
