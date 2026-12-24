import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@workspace/ui/components/accordion"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@workspace/ui/components/collapsible"
import { Button } from "@workspace/ui/components/button"
import { Kbd, KbdGroup } from "@workspace/ui/components/kbd"

import { m } from "@/paraglide/messages"

const sendKeys = ["Enter"]
const lineKeys = ["Shift", "Enter"]

export function HelpCenter() {
  const answers = [
    {
      id: "cancel",
      title: m.board_help_cancel(),
      text: m.board_help_cancel_text(),
    },
    {
      id: "export",
      title: m.board_help_export(),
      text: m.board_help_export_text(),
    },
    {
      id: "invoice",
      title: m.board_help_invoice(),
      text: m.board_help_invoice_text(),
    },
  ]

  const shortcuts = [
    { title: m.board_chat_send(), keys: sendKeys },
    { title: m.board_help_line(), keys: lineKeys },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_help_title()}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-start gap-4">
        <Accordion defaultValue={["cancel"]}>
          {answers.map(({ id, title, text }) => (
            <AccordionItem key={id} value={id}>
              <AccordionTrigger>{title}</AccordionTrigger>
              <AccordionContent>{text}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
        <Collapsible className="w-full">
          <CollapsibleTrigger render={<Button variant="outline" />}>
            {m.board_help_shortcuts()}
          </CollapsibleTrigger>
          <CollapsibleContent>
            <dl className="flex flex-col gap-2 pt-4 text-sm">
              {shortcuts.map(({ title, keys }) => (
                <div
                  key={title}
                  className="flex items-center justify-between gap-4"
                >
                  <dt>{title}</dt>
                  <dd>
                    <KbdGroup>
                      {keys.map((key) => (
                        <Kbd key={key}>{key}</Kbd>
                      ))}
                    </KbdGroup>
                  </dd>
                </div>
              ))}
            </dl>
          </CollapsibleContent>
        </Collapsible>
      </CardContent>
    </Card>
  )
}
