import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@workspace/ui/components/combobox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldSeparator,
  FieldTitle,
} from "@workspace/ui/components/field"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@workspace/ui/components/select"
import { Slider } from "@workspace/ui/components/slider"
import { Switch } from "@workspace/ui/components/switch"
import { useState } from "react"

import { m } from "@/paraglide/messages"

const cities = ["Asia/Ho_Chi_Minh", "Europe/Berlin", "America/New_York", "UTC"]

export function AccountSettings() {
  const [volume, setVolume] = useState(60)
  const digests = [
    { value: "daily", label: m.board_settings_daily() },
    { value: "weekly", label: m.board_settings_weekly() },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_settings_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_settings_text()}</CardDescription>
      </CardHeader>
      <CardContent>
        <FieldGroup>
          <Field orientation="horizontal">
            <FieldContent>
              <FieldLabel htmlFor="board-mentions">
                {m.board_settings_mentions()}
              </FieldLabel>
              <FieldDescription>
                {m.board_settings_mentions_text()}
              </FieldDescription>
            </FieldContent>
            <Switch id="board-mentions" defaultChecked />
          </Field>
          <FieldSeparator />
          <Field>
            <FieldTitle className="w-full justify-between">
              <span id="board-volume">{m.board_settings_volume()}</span>
              <output className="text-muted-foreground tabular-nums">
                {volume}
              </output>
            </FieldTitle>
            <Slider
              aria-labelledby="board-volume"
              value={[volume]}
              onValueChange={(next) => {
                setVolume(typeof next === "number" ? next : (next[0] ?? 0))
              }}
            />
          </Field>
          <Field>
            <FieldLabel htmlFor="board-digest">
              {m.board_settings_digest()}
            </FieldLabel>
            <Select items={digests} defaultValue="weekly">
              <SelectTrigger id="board-digest" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectGroup>
                  {digests.map(({ value, label }) => (
                    <SelectItem key={value} value={value}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectGroup>
              </SelectContent>
            </Select>
          </Field>
          <Field>
            <FieldLabel htmlFor="board-zone">
              {m.board_settings_zone()}
            </FieldLabel>
            <Combobox items={cities} defaultValue="Asia/Ho_Chi_Minh">
              <ComboboxInput
                id="board-zone"
                triggerLabel={m.board_settings_zone_show()}
              />
              <ComboboxContent>
                <ComboboxEmpty>{m.board_settings_zone_empty()}</ComboboxEmpty>
                <ComboboxList>
                  {(city: string) => (
                    <ComboboxItem key={city} value={city}>
                      {city}
                    </ComboboxItem>
                  )}
                </ComboboxList>
              </ComboboxContent>
            </Combobox>
          </Field>
        </FieldGroup>
      </CardContent>
    </Card>
  )
}
