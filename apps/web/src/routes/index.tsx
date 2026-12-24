import { createFileRoute } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { publicPage } from "@/lib/seo"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/")({
  head: () =>
    publicPage({
      path: "/",
      title: m.home_title(),
      description: m.home_description(),
    }),
  component: App,
})

function App() {
  return (
    <div className="flex p-6">
      <div className="flex max-w-md min-w-0 flex-col gap-4 text-sm leading-loose">
        <div>
          <h1 className="font-medium">{m.home_title()}</h1>
          <p>{m.home_next()}</p>
          <p>{m.home_component()}</p>
          <Button className="mt-2">{m.home_button()}</Button>
        </div>
      </div>
    </div>
  )
}
