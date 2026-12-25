import { createFileRoute } from "@tanstack/react-router"

import { BoardPage } from "@/features/board/components/board-page"
import skillLooksCss from "@/features/board/skill-looks.css?url"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/board")({
  head: () => ({
    meta: [{ title: m.board_title() }],
    links: [{ rel: "stylesheet", href: skillLooksCss }],
  }),
  component: BoardPage,
})
