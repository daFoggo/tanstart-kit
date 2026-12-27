import type { ErrorComponentProps } from "@tanstack/react-router"
import { ApiError } from "@workspace/core/errors/api-error"
import { DefaultError as SharedDefaultError } from "@workspace/core/errors/components/default-error"

import { m } from "@/paraglide/messages"

const forbiddenText = (error: unknown) =>
  error instanceof ApiError && error.code === "role_required"
    ? m.error_role_text({ role: error.fields.join(", ") })
    : m.error_forbidden_text()

export function DefaultError({ error }: ErrorComponentProps) {
  return (
    <SharedDefaultError
      error={error}
      texts={{
        forbiddenTitle: m.error_forbidden_title(),
        forbiddenText: forbiddenText(error),
        offlineTitle: m.error_offline_title(),
        offlineText: m.error_offline_text(),
        unavailableTitle: m.error_unavailable_title(),
        unavailableText: m.error_unavailable_text(),
        title: m.error_title(),
        text: m.error_text(),
        reference: m.error_reference(),
        retry: m.error_retry(),
        home: m.error_home(),
      }}
    />
  )
}
