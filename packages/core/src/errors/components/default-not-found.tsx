import { IconMapPinOff } from "@tabler/icons-react"
import { Link, useLocation } from "@tanstack/react-router"
import { ButtonLink } from "@workspace/ui/components/button"
import { StatePage } from "@workspace/ui/components/state"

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
      <ButtonLink render={<Link to="/" />}>{homeLabel}</ButtonLink>
    </StatePage>
  )
}
