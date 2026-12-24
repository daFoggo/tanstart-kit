import {
  IconAlertCircle,
  IconCloudUpload,
  IconFileText,
  IconRefresh,
  IconX,
} from "@tabler/icons-react"
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from "@workspace/ui/components/attachment"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Spinner } from "@workspace/ui/components/spinner"
import { useState } from "react"

import { m } from "@/paraglide/messages"

type Upload = {
  name: string
  state: "uploading" | "processing" | "error" | "done"
}

const status = {
  uploading: m.board_upload_uploading,
  processing: m.board_upload_processing,
  error: m.board_upload_error,
  done: m.board_upload_done,
}

const example: Upload[] = [
  { name: "team-photo.png", state: "uploading" },
  { name: "q2-forecast-final-approved-by-finance-v7.xlsx", state: "error" },
  { name: "contract.pdf", state: "done" },
]

const icon = (state: Upload["state"]) => {
  if (state === "error") return <IconAlertCircle />
  if (state === "done") return <IconFileText />
  return <Spinner aria-hidden />
}

export function UploadQueue() {
  const [uploads, setUploads] = useState(example)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_upload_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_upload_text()}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {uploads.length === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <IconCloudUpload />
              </EmptyMedia>
              <EmptyTitle>{m.board_upload_empty()}</EmptyTitle>
              <EmptyDescription>{m.board_upload_empty_text()}</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button
                onClick={() => {
                  setUploads(example)
                }}
              >
                {m.board_upload_add()}
              </Button>
            </EmptyContent>
          </Empty>
        )}
        {uploads.map(({ name, state }) => (
          <Attachment key={name} state={state} className="w-full">
            <AttachmentMedia>{icon(state)}</AttachmentMedia>
            <AttachmentContent>
              <AttachmentTitle title={name}>{name}</AttachmentTitle>
              <AttachmentDescription>{status[state]()}</AttachmentDescription>
            </AttachmentContent>
            <AttachmentActions>
              {state === "error" && (
                <AttachmentAction
                  aria-label={m.board_upload_retry({ name })}
                  onClick={() => {
                    setUploads((all) =>
                      all.map((one) =>
                        one.name === name ? { name, state: "processing" } : one
                      )
                    )
                  }}
                >
                  <IconRefresh />
                </AttachmentAction>
              )}
              <AttachmentAction
                aria-label={m.board_upload_remove({ name })}
                onClick={() => {
                  setUploads((all) => all.filter((one) => one.name !== name))
                }}
              >
                <IconX />
              </AttachmentAction>
            </AttachmentActions>
          </Attachment>
        ))}
        {uploads.length > 0 && (
          <div aria-hidden className="flex items-center gap-3 px-2">
            <Skeleton className="size-8" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-3 w-2/3" />
              <Skeleton className="h-3 w-1/3" />
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
