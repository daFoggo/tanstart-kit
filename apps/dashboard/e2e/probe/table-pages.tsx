import { Link } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
} from "@workspace/ui/components/pagination"
import { cn } from "@workspace/ui/lib/utils"

const PageLink = ({
  page,
  isOff,
  children,
}: {
  page: number
  isOff: boolean
  children: string
}) => (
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

export const TablePages = ({
  text,
  page,
  count,
}: {
  text: string
  page: number
  count: number
}) => (
  <div className="flex flex-wrap items-center justify-between gap-2">
    <output className="text-sm text-muted-foreground tabular-nums">
      {text}
    </output>
    {count > 1 && (
      <Pagination aria-label="Pages" className="mx-0 w-auto">
        <PaginationContent className="flex-wrap">
          <PageLink page={page - 1} isOff={page <= 1}>
            Previous
          </PageLink>
          <PageLink page={page + 1} isOff={page >= count}>
            Next
          </PageLink>
        </PaginationContent>
      </Pagination>
    )}
  </div>
)
