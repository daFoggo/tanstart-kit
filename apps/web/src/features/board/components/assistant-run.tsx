import { IconChecks, IconFileSearch, IconTerminal2 } from "@tabler/icons-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from "@workspace/ui/components/code-block"
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from "@workspace/ui/components/trace"

import { m } from "@/paraglide/messages"

const file = "checkout.ts"
const command = "pnpm test"
const output = `✓ cart.test.ts (12)
✗ checkout.test.ts (1)
  expected 204, received 409`

export function AssistantRun() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_run_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_run_text()}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Trace>
          <TraceLine>
            <TraceIcon>
              <IconFileSearch />
            </TraceIcon>
            <TraceTitle>{m.board_run_read()}</TraceTitle>
            <TraceDescription>{file}</TraceDescription>
          </TraceLine>
          <TraceCollapsible defaultOpen>
            <TraceCollapsibleTrigger>
              <TraceLine status="error">
                <TraceIcon>
                  <IconTerminal2 />
                </TraceIcon>
                <TraceTitle>{m.board_run_tests()}</TraceTitle>
              </TraceLine>
            </TraceCollapsibleTrigger>
            <TraceCollapsibleContent>
              <CodeBlock size="sm">
                <CodeBlockHeader>
                  <CodeBlockTitle>{command}</CodeBlockTitle>
                </CodeBlockHeader>
                <CodeBlockContent>{output}</CodeBlockContent>
              </CodeBlock>
            </TraceCollapsibleContent>
          </TraceCollapsible>
          <TraceLine status="running">
            <TraceIcon>
              <IconChecks />
            </TraceIcon>
            <TraceTitle>{m.board_run_fix()}</TraceTitle>
          </TraceLine>
        </Trace>
        <p className="text-sm text-pretty">{m.board_run_summary()}</p>
      </CardContent>
    </Card>
  )
}
