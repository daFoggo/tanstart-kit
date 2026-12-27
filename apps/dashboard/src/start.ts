import { createAppStart } from "@workspace/auth/start"

import { getUrlOrigin } from "@/paraglide/runtime"

export const startInstance = createAppStart(getUrlOrigin)
