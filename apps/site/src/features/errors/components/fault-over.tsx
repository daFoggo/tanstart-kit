import { IconCircleCheck } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { PageName } from "@workspace/core/components/page-heading"
import { buttonVariants } from "@workspace/ui/components/button"
import { StatePage } from "@workspace/ui/custom/state"

import { m } from "@/paraglide/messages"

export function FaultOver() {
  return (
    <StatePage
      icon={<IconCircleCheck />}
      title={<PageName>{m.errors_worked()}</PageName>}
      description={m.errors_worked_text()}
    >
      <Link to="/examples/errors" className={buttonVariants()}>
        {m.errors_back()}
      </Link>
    </StatePage>
  )
}
