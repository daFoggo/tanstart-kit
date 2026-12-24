import { m } from "@/paraglide/messages"

export function DefaultNotFound() {
  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>{404}</h1>
      <p>{m.error_not_found()}</p>
    </main>
  )
}
