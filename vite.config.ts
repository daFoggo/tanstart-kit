import outtrue from "outtrue/configs/recommended.json" with { type: "json" }
import { defineConfig } from "vite-plus"

import { importRules } from "./tooling/lint-boundaries"

const generated = [
  "**/routeTree.gen.ts",
  "**/src/paraglide/**",
  ".agents/**",
  ".claude/**",
]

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
    jsPlugins: [
      "@tanstack/eslint-plugin-router",
      "@tanstack/eslint-plugin-query",
      "./tooling/lint-comments.ts",
      ...outtrue.jsPlugins,
    ],
    settings: {
      outtrue: {
        primitives: "src/components",
        // why: without the ui alias and the theme, rules skip the app without a warning
        alias: { "@/": "src/", "@workspace/ui/": "src/" },
        theme: ["../../packages/ui/src/styles/globals.css"],
      },
    },
    categories: { correctness: "error", suspicious: "error", perf: "error" },
    options: {
      typeAware: true,
      typeCheck: true,
      denyWarnings: true,
      reportUnusedDisableDirectives: "error",
    },
    ignorePatterns: [...generated, "**/dist/**"],
    rules: {
      "react/react-in-jsx-scope": "off", // why: the JSX runtime is automatic
      "import/no-unassigned-import": "off", // why: CSS imports
      "eslint/no-underscore-dangle": ["error", { allow: ["_default"] }], // why: zod/mini exports it
      "import/no-cycle": "error",
      "typescript/consistent-type-imports": "error",
      "typescript/no-explicit-any": "error",
      "typescript/no-floating-promises": "error",
      "typescript/no-misused-promises": "error",
      "typescript/switch-exhaustiveness-check": "error",
      "typescript/no-deprecated": "error",
      "typescript/no-non-null-assertion": "error",
      "typescript/consistent-type-assertions": [
        "error",
        { assertionStyle: "never" },
      ],
      "typescript/ban-ts-comment": "error",
      "typescript/only-throw-error": [
        "error",
        {
          allow: [
            {
              from: "package",
              package: "@tanstack/router-core",
              name: ["Redirect", "NotFoundError"],
            },
          ],
        },
      ],
      "eslint/no-console": ["error", { allow: ["error"] }],
      "comments/why-only": "error",
      "promise/valid-params": "off", // why: it mistakes zod's z.catch() for Promise.catch()

      ...Object.fromEntries(
        Object.keys(outtrue.rules).map((rule) => [rule, "error" as const])
      ),
      "outtrue/logical-properties": "off", // why: every language here reads left to right
      "outtrue/index-in-sync": "off", // why: we keep no INDEX.md of components
      "outtrue/semantic-tokens-only": "error",

      // why: the complete react-recommended set of the router plugin
      "@tanstack/router/create-route-property-order": "error",
      "@tanstack/router/route-param-names": "error",
      "@tanstack/router/no-unselected-router-state": "error",

      // why: recommended-strict of the query plugin, minus no-void-query-fn, which needs type information oxlint does not give JS plugins
      "@tanstack/query/exhaustive-deps": "error",
      "@tanstack/query/stable-query-client": "error",
      "@tanstack/query/no-rest-destructuring": "error",
      "@tanstack/query/no-unstable-deps": "error",
      "@tanstack/query/infinite-query-property-order": "error",
      "@tanstack/query/mutation-property-order": "error",
      "@tanstack/query/prefer-query-options": "error",
    },
    // why: later overrides win, so the order matters
    overrides: [
      {
        files: ["{apps,packages}/*/src/**", "tooling/**"],
        rules: {
          "vitest/consistent-test-filename": [
            "error",
            {
              allTestPattern: "\\.test\\.tsx?$",
              pattern: "[\\\\/]__tests__[\\\\/][^\\\\/]+\\.test\\.tsx?$",
            },
          ],
          "unicorn/filename-case": ["error", { case: "kebabCase" }],
        },
      },
      {
        files: ["apps/web/src/**"],
        rules: {
          "oxc/no-barrel-file": ["error", { threshold: 0 }],
          "react/jsx-no-literals": [
            "error",
            {
              noStrings: true,
              ignoreProps: true,
              restrictedAttributes: [
                "title",
                "alt",
                "placeholder",
                "aria-label",
              ],
            },
          ],
          "node/no-process-env": "error",
          "eslint/no-restricted-globals": [
            "error",
            {
              globals: [
                "setTimeout",
                "setInterval",
                "requestAnimationFrame",
                "requestIdleCallback",
              ].map((name) => ({
                name,
                message:
                  "A timer hides an ordering problem. Wait for the event, promise or query state itself.",
              })),
              checkGlobalObject: true,
            },
          ],
          ...importRules("shared"),
        },
      },
      {
        files: ["apps/web/src/routes/**"],
        rules: {
          "unicorn/filename-case": "off", // why: file names are the URL
          // why: other exports are not code-split. The pattern means "any name but Route",
          // since oxlint has no lookahead.
          "no-restricted-exports": [
            "error",
            {
              restrictDefaultExports: { direct: true },
              restrictedNamedExportsPattern:
                "^([^R]|R($|[^o]|o($|[^u]|u($|[^t]|t($|[^e]|e.)))))",
            },
          ],
          ...importRules("route"),
        },
      },
      {
        files: ["apps/web/src/routes/**/*.ts"],
        rules: importRules("route", "server"), // why: a .ts route has no component, only server handlers
      },
      {
        files: ["apps/web/src/routes/**/-*", "apps/web/src/routes/**/-*/**"],
        rules: { "no-restricted-exports": "off" }, // why: "-" marks files that are not routes
      },
      {
        // why: no-barrel-file only sees `export *`
        files: ["apps/web/src/{components,features,lib}/**/index.{ts,tsx}"],
        rules: {
          "no-restricted-exports": [
            "error",
            { restrictedNamedExportsPattern: ".*" },
          ],
        },
      },
      {
        // why: shadcn copies stay as upstream writes them, so they can be updated
        files: ["packages/ui/src/{components,hooks,lib}/**"],
        rules: {
          "outtrue/layout-only-classname": "off",
          "outtrue/no-raw-values": "off",
          "outtrue/no-reach-in-selectors": "off",
          "outtrue/text-contrast": "off",
          "outtrue/no-important": "off",
          "outtrue/prefer-shorthand": "off",
          "comments/why-only": "off",
          "typescript/consistent-type-assertions": "off",
          "typescript/no-unsafe-type-assertion": "off",
          "typescript/restrict-template-expressions": "off",
          "typescript/consistent-return": "off",
          "eslint/no-shadow": "off",
          "eslint/no-underscore-dangle": "off",
          "promise/always-return": "off",
          "react/no-unstable-nested-components": "off",
          "react/no-array-index-key": "off",
          "react/jsx-no-constructed-context-values": "off",
          "react/set-state-in-effect": "off",
          "jsx-a11y/prefer-tag-over-role": "off",
          "jsx-a11y/click-events-have-key-events": "off",
          "jsx-a11y/no-noninteractive-element-interactions": "off",
          "jsx-a11y/no-noninteractive-tabindex": "off",
        },
      },
      {
        files: ["apps/web/scripts/**"],
        rules: { "eslint/no-console": "off" },
      },
      {
        files: ["apps/web/src/env.server.ts"],
        rules: { "node/no-process-env": "off" },
      },
      {
        files: [
          "apps/web/src/lib/**/*.server.ts",
          "apps/web/src/lib/**/__tests__/**",
          "apps/web/src/__tests__/**",
        ],
        rules: importRules("shared", "server"),
      },
      {
        files: ["apps/web/src/lib/session.ts"],
        rules: importRules("shared", "functions"), // why: Start strips .server() bodies
      },
      {
        files: ["apps/web/src/server.ts", "apps/web/src/lib/middleware.ts"],
        rules: importRules("shared", "server"),
      },
      {
        files: ["apps/web/src/features/*/*"],
        rules: importRules("feature"),
      },
      {
        files: ["apps/web/src/features/*/*/**"],
        rules: importRules("featureFolder"),
      },
      {
        files: ["apps/web/src/features/*/*/*/**"],
        rules: importRules("featureSubfolder"),
      },
      {
        files: ["apps/web/src/features/*/__tests__/**"],
        rules: importRules("featureFolder", "server"),
      },
      {
        files: ["apps/web/src/features/*/functions.ts"],
        rules: importRules("feature", "functions"),
      },
      {
        files: ["apps/web/src/features/*/server.ts"],
        rules: importRules("feature", "server"),
      },
      {
        files: ["apps/web/src/features/*/queries.ts"],
        rules: importRules("feature", "queries"),
      },
    ],
  },
  staged: { "*": "vp check --fix" },
})
