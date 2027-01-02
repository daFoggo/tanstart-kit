import { IconMapPinOff } from "@tabler/icons-react"
import { Link, useLocation } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { StatePage } from "@workspace/ui/custom/state"

import { ErrorHeading } from "./error-heading"

export function DefaultNotFound({
  title,
  text,
  homeLabel,
}: {
  title: string
  text: string
  homeLabel: string
}) {
  const href = useLocation({ select: (location) => location.href })
  return (
    <StatePage
      icon={<IconMapPinOff />}
      title={<ErrorHeading cause={href}>{title}</ErrorHeading>}
      description={text}
    >
      <Link to="/" className={buttonVariants()}>
        {homeLabel}
      </Link>
    </StatePage>
  )
}
