import { IconSquare } from "@tabler/icons-react"
import { Link } from "@tanstack/react-router"
import { CodeBlockLine } from "@workspace/ui/components/code-block"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { Fragment, createElement as h } from "react"
import type { ReactNode } from "react"

import { Code } from "@/components/code"
import type { Colored, Node } from "../types"
import { GuideLink } from "./guide-link"

const linkClass =
  "font-medium underline decoration-muted-foreground underline-offset-4 hover:decoration-foreground"

const headingClass = {
  2: "mt-8 text-2xl",
  3: "mt-4 text-xl",
  4: "mt-2 text-lg",
}

const listClass = {
  ol: "list-decimal ps-6 marker:text-muted-foreground",
  ul: "list-disc ps-6 marker:text-muted-foreground",
  checks: "list-none",
}

const textClass = {
  p: "",
  blockquote: "border-s-2 ps-4 text-muted-foreground",
  strong: "font-semibold",
  em: "italic",
}

const showAll = (nodes: Node[]) =>
  h(Fragment, null, ...nodes.map((node) => h(Show, { node })))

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

const showItem = (isTask: boolean) => (nodes: Node[]) =>
  isTask ? (
    <li className="flex gap-2">
      <IconSquare
        aria-hidden="true"
        className="mt-1.5 size-4 shrink-0 text-muted-foreground"
      />
      <div className="flex min-w-0 flex-col gap-2">{showAll(nodes)}</div>
    </li>
  ) : (
    <li>
      <div className="flex min-w-0 flex-col gap-2">{showAll(nodes)}</div>
    </li>
  )

const showCell = (nodes: Node[]) => (
  <TableCell className="min-w-36 align-top wrap-break-word whitespace-normal">
    {showAll(nodes)}
  </TableCell>
)

function Show({ node }: { node: Node }): ReactNode {
  if (typeof node === "string") return node
  switch (node[0]) {
    case "text":
      return <div>{showAll(node[1])}</div>
    case "heading": {
      const [, depth, id, nodes] = node
      return h(
        `h${depth}`,
        {
          id,
          tabIndex: -1,
          className: `scroll-mt-20 font-heading font-semibold tracking-tight text-balance wrap-break-word outline-none ${headingClass[depth]}`,
        },
        showAll(nodes)
      )
    }
    case "pre":
      return (
        <Code text={node[1]}>
          {h(Fragment, null, ...node[2].map(showLine))}
        </Code>
      )
    case "table":
      return (
        <Table>
          <TableHeader>
            {h(
              TableRow,
              null,
              ...node[1].map((nodes) => h(TableHead, null, showAll(nodes)))
            )}
          </TableHeader>
          {h(
            TableBody,
            null,
            ...node[2].map((row) => h(TableRow, null, ...row.map(showCell)))
          )}
        </Table>
      )
    case "list":
      return h(
        node[1] === "ol" ? "ol" : "ul",
        { className: `flex flex-col gap-2 ${listClass[node[1]]}` },
        ...node[2].map(showItem(node[1] === "checks"))
      )
    case "guide": {
      const [, name, hash, nodes] = node
      return (
        <GuideLink name={name} hash={hash} className={linkClass}>
          {showAll(nodes)}
        </GuideLink>
      )
    }
    case "a":
      return (
        <Link to={node[1]} className={linkClass}>
          {showAll(node[2])}
        </Link>
      )
    case "code":
      return (
        <code className="rounded-md bg-muted px-1.5 py-0.5 text-sm wrap-break-word">
          {node[1]}
        </code>
      )
    case "p":
    case "blockquote":
    case "strong":
    case "em":
      return h(node[0], { className: textClass[node[0]] }, showAll(node[1]))
  }
}

export const GuideBody = ({ body }: { body: Node[] }) => showAll(body)
