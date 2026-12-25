import { createFileRoute } from "@tanstack/react-router"

import { BoardPage } from "@/features/board/components/board-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/board")({
  head: () => ({ meta: [{ title: m.board_title() }] }),
  component: BoardPage,
})
