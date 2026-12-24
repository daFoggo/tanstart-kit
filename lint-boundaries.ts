type Layer =
  | "route"
  | "feature"
  | "featureFolder"
  | "featureSubfolder"
  | "shared"
type Role = "functions" | "server" | "queries"
type Path = { name: string; importNames?: string[]; message: string }
type Pattern = { regex: string; message: string }

const direction =
  "Imports go routes -> features -> components, lib. Combine features in a route."
const upward: Pattern = {
  regex: "^(@|\\.\\.(/\\.\\.)*)/(features|routes)(/|$)",
  message: direction,
}

const layers: Record<Layer, Pattern[]> = {
  route: [],
  feature: [upward, { regex: "^\\.\\./", message: direction }],
  featureFolder: [upward, { regex: "^\\.\\./\\.\\./", message: direction }],
  featureSubfolder: [upward, { regex: "^(\\.\\./){3}", message: direction }],
  shared: [upward],
}

/**
 * Import rules for one group of files in apps/web/src. An oxlint override replaces
 * the options of a rule, so each group gets the complete set.
 */
export function importRules(layer: Layer, role?: Role) {
  const patterns = [...layers[layer]]
  const paths: Path[] = [
    ...["zod", "zod/v4"].map((name) => ({
      name,
      message: 'Import from "zod/mini": it adds less client JS.',
    })),
    {
      name: "@tanstack/react-router",
      importNames: ["createLazyFileRoute", "createLazyRoute"],
      message: "Use createFileRoute: Start already splits route components.",
    },
  ]

  if (role !== "functions") {
    paths.push({
      name: "@tanstack/react-start",
      importNames: ["createServerFn"],
      message: "Define server functions in the feature's functions.ts.",
    })
  }
  if (role !== "queries") {
    paths.push({
      name: "@tanstack/react-query",
      importNames: ["queryOptions", "infiniteQueryOptions", "mutationOptions"],
      message: "Define query and mutation options in the feature's queries.ts.",
    })
  }
  if (role !== "server") {
    paths.push({
      name: "@tanstack/react-start/server",
      message: "Use request and cookie APIs in the feature's server.ts.",
    })
    if (role !== "functions") {
      patterns.push({
        regex: "^(\\.|@/).*[./]server$",
        message: "Call server code through the feature's functions.ts.",
      })
    }
  }

  return {
    "no-restricted-imports": ["error" as const, { paths, patterns }] satisfies [
      string,
      object,
    ],
  }
}
