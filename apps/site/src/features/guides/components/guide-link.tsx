import { Link, createLink } from "@tanstack/react-router"
import type { LinkComponentProps } from "@tanstack/react-router"
import type { ComponentProps } from "react"

import { guideParams } from "../guide-path"
import { showPart } from "../show-part"

const HeadingLink = createLink(
  ({ "aria-current": current, children, ...props }: ComponentProps<"a">) => (
    <a {...props} aria-current={current && "location"}>
      {children}
    </a>
  )
)

export function GuideLink({
  name,
  hash,
  onClick,
  ...props
}: Omit<LinkComponentProps, "to" | "params" | "hash" | "onClick"> & {
  name: string
  hash?: string
  onClick?: () => void
}) {
  const To = hash ? HeadingLink : Link
  return (
    <To
      to="/docs/{-$name}"
      params={guideParams(name)}
      hash={hash}
      preload="intent"
      activeOptions={{ exact: true, includeHash: !!hash }}
      onClick={(event) => {
        onClick?.()
        const isNewTab = event.ctrlKey || event.metaKey || event.shiftKey
        const isHere = event.currentTarget.pathname === location.pathname
        if (isHere && !isNewTab) showPart(hash)
      }}
      {...props}
    />
  )
}
