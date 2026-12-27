import { createErrorHandler } from "@workspace/core/request/error-handler"
import { defineErrorHandler } from "nitro"

import { errorPage } from "@/lib/error-page"

export default defineErrorHandler(createErrorHandler(errorPage))
