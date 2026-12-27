import type { ExtendKcContext } from "keycloakify/login"

import type { ThemeName } from "../kc.gen"

export type KcContext = ExtendKcContext<
  { themeName: ThemeName; properties: Record<string, string> },
  {}
>
