import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@workspace/ui/components/alert"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Progress,
  ProgressLabel,
  ProgressValue,
} from "@workspace/ui/components/progress"
import { toast } from "@workspace/ui/components/toast"
import { IconAlertTriangle } from "@tabler/icons-react"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

export function PlanUsage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_plan_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_plan_text()}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Progress value={92} locale={getLocale()}>
          <ProgressLabel>{m.board_plan_storage()}</ProgressLabel>
          <ProgressValue />
        </Progress>
        <Progress value={34} locale={getLocale()}>
          <ProgressLabel>{m.board_plan_seats()}</ProgressLabel>
          <ProgressValue />
        </Progress>
        <Alert role="note">
          <IconAlertTriangle />
          <AlertTitle>{m.board_plan_warning()}</AlertTitle>
          <AlertDescription>{m.board_plan_warning_text()}</AlertDescription>
        </Alert>
      </CardContent>
      <CardFooter>
        <Button
          className="w-full"
          onClick={() => {
            toast.add({ type: "success", title: m.board_plan_done() })
          }}
        >
          {m.board_plan_upgrade()}
        </Button>
      </CardFooter>
    </Card>
  )
}
