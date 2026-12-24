import { Link } from "@tanstack/react-router"

import { m } from "@/paraglide/messages"

export function DefaultNotFound() {
  return (
    <main className="container mx-auto p-4 pt-16">
      <h1>{m.error_not_found_title()}</h1>
      <p>{m.error_not_found()}</p>
      <Link to="/" className="underline">
        {m.error_home()}
      </Link>
    </main>
  )
}
