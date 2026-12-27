import type { ErrorComponentProps } from "@tanstack/react-router"
import { DefaultError as SharedDefaultError } from "@workspace/core/errors/components/default-error"

import { m } from "@/paraglide/messages"

export function DefaultError({ error }: ErrorComponentProps) {
  return (
    <SharedDefaultError
      error={error}
      texts={{
        forbiddenTitle: m.error_forbidden_title(),
        forbiddenText: m.error_forbidden_text(),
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
