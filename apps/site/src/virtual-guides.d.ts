declare module "virtual:guides" {
  import type { Guide, GuideName } from "@/features/guides/types"

  export const guides: GuideName[]
  export const files: Record<string, () => Promise<{ guide: Guide }>>
}

declare module "virtual:guide-parts" {
  import type { Part } from "@/features/guides/types"

  export const parts: Part[]
}
