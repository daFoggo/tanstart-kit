import { urlPatterns } from "@workspace/core/request/url-patterns"

export default {
  outdir: "./src/paraglide",
  strategy: ["url", "baseLocale"],
  urlPatterns,
  emitTsDeclarations: true,
}
