import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
} from "@workspace/ui/components/code-block"
import type { ReactNode } from "react"

import { CopyButton } from "./copy-button"

export function Code({
  text,
  children,
}: {
  text: string
  children: ReactNode
}) {
  return (
    <CodeBlock lang="en">
      <CodeBlockActions className="[[data-slot=code-block]>&]:opacity-100">
        <CopyButton value={text} />
      </CodeBlockActions>
      <CodeBlockContent>{children}</CodeBlockContent>
    </CodeBlock>
  )
}
