import { useSuspenseQuery } from "@tanstack/react-query"

import { profileQuery } from "../queries"

export function AccountPage() {
  const { data: profile } = useSuspenseQuery(profileQuery)

  return (
    <main className="flex flex-col gap-2 p-6 text-sm">
      <h1 className="font-medium">{profile.name}</h1>
      <p>{profile.email ?? "No email"}</p>
    </main>
  )
}
