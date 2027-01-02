import { createFileRoute } from "@tanstack/react-router"

import { FaultList } from "@/features/errors/components/fault-list"
import { NoteForm } from "@/features/errors/components/note-form"
import { ExamplePage } from "@/features/examples/components/example-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/_authed/errors/")({
  head: () => ({ meta: [{ title: m.examples_errors_title() }] }),
  component: Errors,
})

function Errors() {
  return (
    <ExamplePage name="errors">
      <FaultList />
      <NoteForm />
    </ExamplePage>
  )
}
