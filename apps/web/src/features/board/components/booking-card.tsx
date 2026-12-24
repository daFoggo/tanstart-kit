import { Button } from "@workspace/ui/components/button"
import { Calendar } from "@workspace/ui/components/calendar"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { toast } from "@workspace/ui/components/toast"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const times = ["09:00", "10:30", "13:00", "14:30", "16:00", "17:30"]
const firstDay = new Date(2026, 5, 15)

const format = (options: Intl.DateTimeFormatOptions) => {
  const formatter = new Intl.DateTimeFormat(getLocale(), options)
  return (date: Date) => formatter.format(date)
}

export function BookingCard() {
  const [day, setDay] = useState<Date | undefined>(firstDay)
  const [time, setTime] = useState("10:30")
  const fullDay = format({ dateStyle: "full" })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_booking_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_booking_text()}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col items-center gap-4">
        <Calendar
          mode="single"
          required
          selected={day}
          onSelect={setDay}
          defaultMonth={firstDay}
          today={firstDay}
          disabled={{ before: firstDay }}
          formatters={{
            formatCaption: format({ month: "long", year: "numeric" }),
            formatWeekdayName: format({ weekday: "narrow" }),
          }}
          labels={{
            labelNext: () => m.board_booking_next(),
            labelPrevious: () => m.board_booking_previous(),
            labelNav: () => m.board_booking_months(),
            labelDayButton: fullDay,
            labelWeekday: format({ weekday: "long" }),
            labelGrid: format({ month: "long", year: "numeric" }),
          }}
        />
        <ToggleGroup
          aria-label={m.board_booking_time()}
          variant="outline"
          spacing={2}
          className="grid w-full grid-cols-3"
          value={[time]}
          onValueChange={([next]) => {
            if (next) setTime(next)
          }}
        >
          {times.map((slot) => (
            <ToggleGroupItem key={slot} value={slot} className="w-full">
              {slot}
            </ToggleGroupItem>
          ))}
        </ToggleGroup>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          onClick={() => {
            if (!day) return
            toast.add({
              type: "success",
              title: m.board_booking_done({ day: fullDay(day), time }),
            })
          }}
        >
          {m.board_booking_submit()}
        </Button>
      </CardFooter>
    </Card>
  )
}
