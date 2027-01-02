import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockLine,
} from "@workspace/ui/components/code-block"
import { Fragment, createElement as h } from "react"
import type { ReactNode } from "react"

import { CopyButton } from "./copy-button"

export type Colored = [text: string, light: string, dark: string]

export function Code({
  text,
  children,
}: {
  text: string
  children: ReactNode
}) {
  return (
    <CodeBlock>
      <CodeBlockActions className="[[data-slot=code-block]>&]:opacity-100">
        <CopyButton value={text} />
      </CodeBlockActions>
      <CodeBlockContent lang="en">{children}</CodeBlockContent>
    </CodeBlock>
  )
}

const showLine = (line: Colored[]) => (
  <CodeBlockLine>
    {line.length > 0
      ? h(
          Fragment,
          null,
          ...line.map(([text, light, dark]) =>
            h(
              "span",
              { style: { color: `light-dark(${light}, ${dark})` } },
              text
            )
          )
        )
      : undefined}
  </CodeBlockLine>
)

export const ColoredCode = ({
  text,
  lines,
}: {
  text: string
  lines: Colored[][]
}) => <Code text={text}>{h(Fragment, null, ...lines.map(showLine))}</Code>
