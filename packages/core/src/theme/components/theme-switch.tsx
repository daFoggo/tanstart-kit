import { IconDeviceDesktop, IconMoon, IconSun } from "@tabler/icons-react"
import { useMutation, useQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { FailureAlert } from "@workspace/ui/custom/failure-alert"

import { failureText } from "../../form/failure-text"
import { saveThemeMutation, themeQuery } from "../queries"
import { themeSchema } from "../schemas"

const themes = [
  { value: "light", Icon: IconSun },
  { value: "dark", Icon: IconMoon },
  { value: "system", Icon: IconDeviceDesktop },
] as const

export function ThemeSwitch({
  texts,
  showNames = false,
}: {
  showNames?: boolean
  texts: Record<
    "label" | "light" | "dark" | "system" | "failed" | "offline",
    string
  >
}) {
  const { data: theme = "system" } = useQuery(themeQuery)
  const { mutate, isError, error } = useMutation(saveThemeMutation)
  const hydrated = useHydrated()

  return (
    <>
      <ToggleGroup
        aria-label={texts.label}
        variant="outline"
        spacing={showNames ? 2 : 0}
        className={showNames ? "flex-wrap" : undefined}
        disabled={!hydrated}
        value={[theme]}
        onValueChange={([value]) => {
          if (value) mutate(themeSchema.parse(value))
        }}
      >
        {themes.map(({ value, Icon }) => (
          <ToggleGroupItem
            key={value}
            value={value}
            aria-label={texts[value]}
            className={
              showNames
                ? "h-auto min-h-8 shrink py-1 whitespace-normal"
                : undefined
            }
          >
            {showNames ? texts[value] : <Icon aria-hidden="true" />}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {isError && (
        <div className="basis-full">
          <FailureAlert>
            {failureText(error, {
              offline: texts.offline,
              forbidden: texts.failed,
              unanswered: texts.failed,
              fallback: texts.failed,
            })}
          </FailureAlert>
        </div>
      )}
    </>
  )
}
