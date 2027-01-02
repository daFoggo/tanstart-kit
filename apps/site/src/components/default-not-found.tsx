import { DefaultNotFound as SharedDefaultNotFound } from "@workspace/core/errors/components/default-not-found"

import { m } from "@/paraglide/messages"

export function DefaultNotFound() {
  return (
    <SharedDefaultNotFound
      title={m.error_not_found_title()}
      text={m.error_not_found()}
      homeLabel={m.error_home()}
    />
  )
}
