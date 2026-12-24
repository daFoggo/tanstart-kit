import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"

import { m } from "@/paraglide/messages"
import { saveDisplayNameMutation, displayNameQuery } from "../queries"
import { DISPLAY_NAME_MAX } from "../schemas"

export function PreferencesPage() {
  const { data: name } = useSuspenseQuery(displayNameQuery)
  const shownName = name ?? m.preferences_guest()
  const save = useMutation(saveDisplayNameMutation)
  const hydrated = useHydrated()

  return (
    <main className="flex flex-col gap-4 p-6 text-sm">
      <h1 className="font-medium">
        {m.preferences_hello({ name: shownName })}
      </h1>
      <form
        method="post"
        className="flex items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget).get("name")
          if (typeof value === "string") save.mutate(value)
        }}
      >
        <label htmlFor="name">{m.preferences_name()}</label>
        <input
          id="name"
          name="name"
          required
          pattern=".*\S.*"
          title={m.preferences_name_hint()}
          maxLength={DISPLAY_NAME_MAX}
          defaultValue={shownName}
          className="rounded-md border px-2 py-1"
        />
        <Button type="submit" disabled={!hydrated || save.isPending}>
          {m.preferences_save()}
        </Button>
      </form>
      {save.isError && <p role="alert">{m.preferences_save_failed()}</p>}
    </main>
  )
}
