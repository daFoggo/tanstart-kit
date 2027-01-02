import * as React from "react"
import { IconAlertCircle } from "@tabler/icons-react"

import { Alert, AlertDescription } from "@workspace/ui/components/alert"

function FailureAlert({ children }: { children: React.ReactNode }) {
  return (
    <Alert variant="destructive" className="border-0 p-0">
      <IconAlertCircle aria-hidden="true" />
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}

export { FailureAlert }
