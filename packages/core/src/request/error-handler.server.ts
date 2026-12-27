import { wantsPage } from "../errors/error-page"
import { logError } from "./log.server"

type ErrorPage = (failure: { status: number; request: Request }) => Response

export const createErrorHandler =
  (errorPage: ErrorPage) =>
  (error: Error & { status: number }, { req }: { req: Request }) => {
    if (error.status >= 500) logError("route", req, error)
    return import.meta.env.PROD && wantsPage(req)
      ? errorPage({ status: error.status, request: req })
      : undefined
  }
