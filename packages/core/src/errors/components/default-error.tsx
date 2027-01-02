import { IconAlertTriangle, IconLock } from "@tabler/icons-react"
import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"
import { isModuleNotFoundError } from "@tanstack/router-core"
import { buttonVariants } from "@workspace/ui/components/button"
import { StatePage } from "@workspace/ui/custom/state"
import { cn } from "@workspace/ui/lib/utils"

import { ApiError, readRequestId } from "../api-error"
import { isFileMissing } from "../missing-file"
import { ErrorHeading } from "./error-heading"

type DefaultErrorTexts = {
  forbiddenTitle: string
  forbiddenText: string
  offlineTitle: string
  offlineText: string
  unavailableTitle: string
  unavailableText: string
  title: string
  text: string
  reference: string
  retry: string
  home: string
}

const sameAddress = ""
const unavailable = new Set([429, 502, 503, 504])

function describe(status: number, texts: DefaultErrorTexts) {
  if (status === 403) {
    return { title: texts.forbiddenTitle, text: texts.forbiddenText }
  }
  if (status === 0) {
    return { title: texts.offlineTitle, text: texts.offlineText }
  }
  if (unavailable.has(status)) {
    return {
      title: texts.unavailableTitle,
      text: texts.unavailableText,
    }
  }
  return { title: texts.title, text: texts.text, isUnexpected: true }
}

function readStatus(error: unknown) {
  if (error instanceof ApiError) return error.status
  if (isFileMissing(error)) return 503
  return isModuleNotFoundError(error) ? 0 : 500
}

export function DefaultError({
  error,
  texts,
}: Pick<ErrorComponentProps, "error"> & { texts: DefaultErrorTexts }) {
  const router = useRouter()
  const { reset } = useQueryErrorResetBoundary()
  const status = readStatus(error)
  const { title, text, isUnexpected = false } = describe(status, texts)
  const id = isUnexpected && status >= 500 ? readRequestId(error) : undefined

  return (
    <StatePage
      icon={status === 403 ? <IconLock /> : <IconAlertTriangle />}
      title={<ErrorHeading cause={error}>{title}</ErrorHeading>}
      description={text}
    >
      {id !== undefined && (
        <p className="text-muted-foreground">
          {texts.reference} <code className="text-xs">{id}</code>
        </p>
      )}
      <div className="flex flex-wrap justify-center gap-2">
        {status !== 403 && (
          <a
            className={buttonVariants()}
            href={sameAddress}
            onClick={(event) => {
              const { button, altKey, ctrlKey, metaKey, shiftKey } = event
              if (button !== 0 || altKey || ctrlKey || metaKey || shiftKey) {
                return
              }
              if (isFileMissing(error)) return
              event.preventDefault()
              reset()
              void router.invalidate()
            }}
          >
            {texts.retry}
          </a>
        )}
        {(status === 403 || isUnexpected) && (
          <Link
            to="/"
            className={cn(
              buttonVariants({
                variant: status === 403 ? "default" : "outline",
              })
            )}
          >
            {texts.home}
          </Link>
        )}
      </div>
    </StatePage>
  )
}
