import { IconAlertTriangle, IconLock } from "@tabler/icons-react"
import { useQueryErrorResetBoundary } from "@tanstack/react-query"
import { Link, useHydrated, useRouter } from "@tanstack/react-router"
import type { ErrorComponentProps } from "@tanstack/react-router"
import { isModuleNotFoundError } from "@tanstack/router-core"
import { Button, ButtonLink } from "@workspace/ui/components/button"
import {
  PageActions,
  PageCode,
  PageDescription,
} from "@workspace/ui/components/page"
import { StatePage } from "@workspace/ui/components/state"

import { ApiError, readRequestId } from "../api-error"
import { ErrorHeading } from "./error-heading"

export type DefaultErrorTexts = {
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
  return isModuleNotFoundError(error) ? 0 : 500
}

export function DefaultError({
  error,
  texts,
}: Pick<ErrorComponentProps, "error"> & { texts: DefaultErrorTexts }) {
  const router = useRouter()
  const hydrated = useHydrated()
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
        <PageDescription>
          {texts.reference} <PageCode>{id}</PageCode>
        </PageDescription>
      )}
      <PageActions>
        {status !== 403 && (
          <Button
            disabled={!hydrated}
            onClick={() => {
              reset()
              void router.invalidate()
            }}
          >
            {texts.retry}
          </Button>
        )}
        {(status === 403 || isUnexpected) && (
          <ButtonLink
            variant={status === 403 ? "default" : "outline"}
            render={<Link to="/" />}
          >
            {texts.home}
          </ButtonLink>
        )}
      </PageActions>
    </StatePage>
  )
}
