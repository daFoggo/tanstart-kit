import { useMutation, useQuery } from "@tanstack/react-query"

import { m } from "@/paraglide/messages"
import { saveThemeMutation, themeQuery } from "../queries"
import { themeSchema } from "../schemas"

export function ThemeSelect() {
  const { data: theme = "system" } = useQuery(themeQuery)
  const { mutate, isError } = useMutation(saveThemeMutation)
  return (
    <>
      <label className="flex items-center gap-2">
        {m.theme_label()}
        <select
          className="rounded-md border bg-background px-2 py-1"
          value={theme}
          onChange={(event) => {
            mutate(themeSchema.parse(event.target.value))
          }}
        >
          <option value="system">{m.theme_system()}</option>
          <option value="light">{m.theme_light()}</option>
          <option value="dark">{m.theme_dark()}</option>
        </select>
      </label>
      {isError && <p role="alert">{m.theme_failed()}</p>}
    </>
  )
}
