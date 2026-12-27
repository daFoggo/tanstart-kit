import { FailureAlert } from "@workspace/ui/components/failure-alert"
import { failureText } from "@workspace/core/form/failure-text"

import { m } from "@/paraglide/messages"

export const writeErrorText = (
  error: unknown,
  fallback: string,
  unanswered: string = m.form_unanswered()
) =>
  failureText(error, {
    fallback,
    unanswered,
    offline: m.form_offline(),
    forbidden: m.form_forbidden(),
  })

export function FormError({
  error,
  fallback,
  unanswered,
}: {
  error: unknown
  fallback: string
  unanswered?: string
}) {
  return (
    <FailureAlert>{writeErrorText(error, fallback, unanswered)}</FailureAlert>
  )
}
