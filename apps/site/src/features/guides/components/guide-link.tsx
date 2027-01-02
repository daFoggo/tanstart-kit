import { Link } from "@tanstack/react-router"
import type { LinkComponentProps } from "@tanstack/react-router"

import { guideParams } from "../guide-path"

export function GuideLink({
  name,
  hash,
  ...props
}: Omit<LinkComponentProps, "to" | "params" | "hash"> & {
  name: string
  hash?: string
}) {
  return (
    <Link
      to="/docs/{-$name}"
      params={guideParams(name)}
      hash={hash}
      activeOptions={{ exact: true, includeHash: false }}
      onClick={() => {
        // why: a second click on one link changes no address, so the page does not hear of it, https://tanstack.com/router/latest/docs/framework/react/api/router/RouterType#navigate-method
        const heading = hash ? document.getElementById(hash) : undefined
        heading?.scrollIntoView()
        heading?.focus({ preventScroll: true })
      }}
      {...props}
    />
  )
}
