import { defineConfig } from "vite-plus"

const generated = ["**/routeTree.gen.ts", ".agents/**", ".claude/**"]

export default defineConfig({
  fmt: {
    endOfLine: "lf",
    semi: false,
    singleQuote: false,
    tabWidth: 2,
    trailingComma: "es5",
    printWidth: 80,
    sortTailwindcss: {
      stylesheet: "packages/ui/src/styles/globals.css",
      functions: ["cn", "cva"],
    },
    ignorePatterns: [...generated, "pnpm-lock.yaml"],
  },
  lint: {
    plugins: [
      "typescript",
      "react",
      "jsx-a11y",
      "import",
      "oxc",
      "promise",
      "node",
      "unicorn",
      "vitest",
    ],
    jsPlugins: ["@tanstack/eslint-plugin-router"],
    categories: { correctness: "error", suspicious: "error", perf: "error" },
    options: { typeAware: true, typeCheck: true, denyWarnings: true },
    ignorePatterns: [...generated, "**/dist/**"],
    rules: {
      "react/react-in-jsx-scope": "off", // automatic JSX runtime
      "import/no-unassigned-import": "off", // CSS imports
      "eslint/no-underscore-dangle": ["error", { allow: ["_default"] }], // zod/mini
      "import/no-cycle": "error",
      "typescript/consistent-type-imports": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "@tanstack/router/create-route-property-order": "error",
    },
  },
  staged: { "*": "vp check --fix" },
})
