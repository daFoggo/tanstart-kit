declare module "virtual:examples" {
  import type { ExampleName, Source } from "@/features/examples/types"

  export const files: Record<ExampleName, () => Promise<{ sources: Source[] }>>
}
