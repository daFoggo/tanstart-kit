import type * as React from "react"

function NoScript({ children }: { children: React.ReactNode }) {
  return <noscript>{children}</noscript>
}

export { NoScript }
