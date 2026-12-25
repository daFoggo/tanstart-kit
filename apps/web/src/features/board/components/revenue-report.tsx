import { Badge } from "@workspace/ui/components/badge"
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/chart"
import {
  ToggleGroup,
  ToggleGroupItem,
} from "@workspace/ui/components/toggle-group"
import { useState } from "react"
import { Bar, BarChart, CartesianGrid, XAxis } from "recharts"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const revenue = [18_600, 21_400, 19_800, 24_100, 23_300, 28_900].map(
  (amount, month) => ({ month: new Date(Date.UTC(2026, month, 1)), amount })
)

export function RevenueReport() {
  const [months, setMonths] = useState("6")
  const shown = revenue.slice(-Number(months))
  const total = shown.reduce((sum, { amount }) => sum + amount, 0)
  const money = new Intl.NumberFormat(getLocale(), {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  })
  const monthName = new Intl.DateTimeFormat(getLocale(), {
    month: "short",
    timeZone: "UTC",
  })

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_revenue_title()}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-2xl font-semibold tracking-tight tabular-nums">
            {money.format(total)}
          </p>
          <ToggleGroup
            aria-label={m.board_revenue_range()}
            variant="outline"
            size="sm"
            value={[months]}
            onValueChange={([next]) => {
              if (next) setMonths(next)
            }}
          >
            <ToggleGroupItem value="3">
              {m.board_revenue_months({ count: 3 })}
            </ToggleGroupItem>
            <ToggleGroupItem value="6">
              {m.board_revenue_months({ count: 6 })}
            </ToggleGroupItem>
          </ToggleGroup>
        </div>
        <ChartContainer
          className="w-full"
          config={{
            amount: { label: m.board_revenue_title(), color: "var(--primary)" },
          }}
        >
          <BarChart
            accessibilityLayer
            title={m.board_revenue_title()}
            data={shown}
          >
            <CartesianGrid vertical={false} />
            <XAxis
              dataKey="month"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value: Date) => monthName.format(value)}
            />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  hideLabel
                  formatter={(value) => money.format(Number(value))}
                />
              }
            />
            <Bar dataKey="amount" fill="var(--color-amount)" radius={4} />
          </BarChart>
        </ChartContainer>
      </CardContent>
      <CardFooter className="gap-2">
        <Badge variant="secondary">
          {new Intl.NumberFormat(getLocale(), {
            style: "percent",
            signDisplay: "always",
          }).format(0.24)}
        </Badge>
        <span className="text-sm text-muted-foreground">
          {m.board_revenue_change()}
        </span>
      </CardFooter>
    </Card>
  )
}
