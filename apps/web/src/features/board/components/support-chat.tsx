import { IconArrowUp, IconFileText } from "@tabler/icons-react"
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@workspace/ui/components/attachment"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Bubble, BubbleContent } from "@workspace/ui/components/bubble"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from "@workspace/ui/components/input-group"
import { Marker, MarkerContent } from "@workspace/ui/components/marker"
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
} from "@workspace/ui/components/message"
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@workspace/ui/components/message-scroller"
import { useState } from "react"

import { m } from "@/paraglide/messages"

const agent = "JW"
const invoice = { name: "invoice-1042.pdf", size: "84 kB" }

export function SupportChat() {
  const [sent, setSent] = useState<string[]>([])

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_chat_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_chat_text()}</CardDescription>
      </CardHeader>
      <CardContent className="h-80">
        <MessageScrollerProvider autoScroll>
          <MessageScroller>
            <MessageScrollerViewport>
              <MessageScrollerContent>
                <MessageScrollerItem messageId="day">
                  <Marker variant="separator">
                    <MarkerContent>{m.board_chat_today()}</MarkerContent>
                  </Marker>
                </MessageScrollerItem>
                <MessageScrollerItem messageId="question">
                  <Message align="end">
                    <MessageContent>
                      <Bubble align="end">
                        <BubbleContent>{m.board_chat_question()}</BubbleContent>
                      </Bubble>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
                <MessageScrollerItem messageId="answer">
                  <Message>
                    <MessageAvatar>
                      <Avatar>
                        <AvatarFallback>{agent}</AvatarFallback>
                      </Avatar>
                    </MessageAvatar>
                    <MessageContent>
                      <Bubble variant="muted">
                        <BubbleContent>{m.board_chat_answer()}</BubbleContent>
                      </Bubble>
                      <Attachment size="sm">
                        <AttachmentMedia>
                          <IconFileText />
                        </AttachmentMedia>
                        <AttachmentContent>
                          <AttachmentTitle>{invoice.name}</AttachmentTitle>
                          <AttachmentDescription>
                            {invoice.size}
                          </AttachmentDescription>
                        </AttachmentContent>
                      </Attachment>
                    </MessageContent>
                  </Message>
                </MessageScrollerItem>
                {sent.map((text, position) => (
                  <MessageScrollerItem
                    key={`${String(position)}-${text}`}
                    messageId={`sent-${String(position)}`}
                    scrollAnchor
                  >
                    <Message align="end">
                      <MessageContent>
                        <Bubble align="end">
                          <BubbleContent>{text}</BubbleContent>
                        </Bubble>
                        <MessageFooter>{m.board_chat_sent()}</MessageFooter>
                      </MessageContent>
                    </Message>
                  </MessageScrollerItem>
                ))}
              </MessageScrollerContent>
            </MessageScrollerViewport>
          </MessageScroller>
        </MessageScrollerProvider>
      </CardContent>
      <CardFooter>
        <form
          className="w-full"
          onSubmit={(event) => {
            event.preventDefault()
            const text = new FormData(event.currentTarget).get("message")
            if (typeof text !== "string" || !text.trim()) return
            setSent((all) => [...all, text.trim()])
            event.currentTarget.reset()
          }}
        >
          <InputGroup>
            <InputGroupTextarea
              name="message"
              rows={1}
              aria-label={m.board_chat_message()}
              placeholder={m.board_chat_example()}
              onKeyDown={(event) => {
                if (
                  event.key === "Enter" &&
                  !event.shiftKey &&
                  !event.nativeEvent.isComposing
                ) {
                  event.preventDefault()
                  event.currentTarget.form?.requestSubmit()
                }
              }}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton
                type="submit"
                variant="default"
                size="icon-sm"
                aria-label={m.board_chat_send()}
              >
                <IconArrowUp />
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
      </CardFooter>
    </Card>
  )
}
