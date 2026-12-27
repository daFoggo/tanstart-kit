import { Link } from "@tanstack/react-router"
import { FrameFooter, FrameStatus } from "@workspace/ui/components/frame"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"

import { m } from "@/paraglide/messages"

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
    <FrameFooter>
      <FrameStatus>{text}</FrameStatus>
      {count > 1 && (
        <Pagination aria-label={m.pages_label()} className="mx-0 w-auto">
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious
                text={m.pages_previous()}
                aria-label={m.pages_previous()}
                tabIndex={page <= 1 ? -1 : undefined}
                render={
                  <Link
                    to="."
                    activeOptions={{ exact: true }}
                    search={(current) => ({ ...current, page: page - 1 })}
                    disabled={page <= 1}
                  />
                }
              />
            </PaginationItem>
            <PaginationItem>
              <PaginationNext
                text={m.pages_next()}
                aria-label={m.pages_next()}
                tabIndex={page >= count ? -1 : undefined}
                render={
                  <Link
                    to="."
                    activeOptions={{ exact: true }}
                    search={(current) => ({ ...current, page: page + 1 })}
                    disabled={page >= count}
                  />
                }
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      )}
    </FrameFooter>
  )
}
