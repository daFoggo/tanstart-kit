import { Button } from "@workspace/ui/components/button"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"

import { m } from "@/paraglide/messages"

export const skillLooks = [
  "better-colors",
  "better-typography",
  "better-ui",
  "better-layout",
  "better-motion",
  "better-accessibility",
]

export function SkillLooks({
  value,
  onChange,
}: {
  value: string[]
  onChange: (value: string[]) => void
}) {
  return (
    <div className="z-20 -mx-4 flex flex-wrap items-center gap-2 border-b bg-background px-4 py-3 sm:sticky sm:top-0">
      <Button size="sm" variant="outline" onClick={() => onChange([])}>
        {m.board_looks_before()}
      </Button>
      <Button size="sm" onClick={() => onChange(skillLooks)}>
        {m.board_looks_after()}
      </Button>
      <ToggleGroup
        multiple
        aria-label={m.board_looks_label()}
        variant="outline"
        size="sm"
        className="flex-wrap"
        value={value}
        onValueChange={onChange}
      >
        {skillLooks.map((skill) => (
          <ToggleGroupItem key={skill} value={skill}>
            {skill}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}
