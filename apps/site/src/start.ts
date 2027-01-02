import { createAppStart } from "@workspace/core/request/start"

import { getUrlOrigin } from "@/paraglide/runtime"

export const startInstance = createAppStart(getUrlOrigin, [])
