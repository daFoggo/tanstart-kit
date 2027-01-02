import { IconChevronLeft, IconChevronRight } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@workspace/ui/components/pagination"
import { cn } from "@workspace/ui/lib/utils"
import type { ReactNode } from "react"

import { m } from "@/paraglide/messages"

function PageLink({
  page,
  isOff,
  children,
}: {
  page: number
  isOff: boolean
  children: ReactNode
}) {
  return (
    <PaginationItem>
      <Link
        to="."
        activeOptions={{ exact: true }}
        search={(current) => ({ ...current, page })}
        disabled={isOff}
        tabIndex={isOff ? -1 : undefined}
        className={cn(
          buttonVariants({ variant: "ghost" }),
          isOff && "pointer-events-none opacity-50"
        )}
      >
        {children}
      </Link>
    </PaginationItem>
  )
}

export function TablePages({
  text,
  page,
  count,
}: {
  text: string
  page: number
  count: number
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <output className="text-sm text-muted-foreground tabular-nums">
        {text}
      </output>
      {count > 1 && (
        <Pagination aria-label={m.pages_label()} className="mx-0 w-auto">
          <PaginationContent className="flex-wrap">
            <PageLink page={page - 1} isOff={page <= 1}>
              <IconChevronLeft aria-hidden="true" data-icon="inline-start" />
              {m.pages_previous()}
            </PageLink>
            <PageLink page={page + 1} isOff={page >= count}>
              {m.pages_next()}
              <IconChevronRight aria-hidden="true" data-icon="inline-end" />
            </PageLink>
          </PaginationContent>
        </Pagination>
      )}
    </div>
  )
}
