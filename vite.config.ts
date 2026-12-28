import outtrue from "outtrue/configs/recommended.json" with { type: "json" }
import { defineConfig } from "vite-plus"

import { importRules } from "./tooling/lint-boundaries"

const anyNameButRoute = "^([^R]|R($|[^o]|o($|[^u]|u($|[^t]|t($|[^e]|e.)))))"

const noLiterals = {
  noStrings: true,
  ignoreProps: true,
  restrictedAttributes: [
    "title",
    "alt",
    "placeholder",
    "aria-label",
    "aria-roledescription",
  ],
}

const generated = [
  "**/routeTree.gen.ts",
  "**/src/paraglide/**",
  "**/kc.gen.tsx",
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
      "./tooling/lint-markup.ts",
      ...outtrue.jsPlugins,
    ],
    settings: {
      outtrue: {
        primitives: "src/components",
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
      "react/react-in-jsx-scope": "off",
      "import/no-unassigned-import": "off",
      "eslint/no-underscore-dangle": ["error", { allow: ["_default"] }],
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
      "promise/valid-params": "off",

      ...Object.fromEntries(
        Object.keys(outtrue.rules).map((rule) => [rule, "error" as const])
      ),
      "outtrue/logical-properties": "off",
      "outtrue/index-in-sync": "off",
      "outtrue/semantic-tokens-only": "error",

      "@tanstack/router/create-route-property-order": "error",
      "@tanstack/router/route-param-names": "error",
      "@tanstack/router/no-unselected-router-state": "error",

      "@tanstack/query/exhaustive-deps": "error",
      "@tanstack/query/stable-query-client": "error",
      "@tanstack/query/no-rest-destructuring": "error",
      "@tanstack/query/no-unstable-deps": "error",
      "@tanstack/query/infinite-query-property-order": "error",
      "@tanstack/query/mutation-property-order": "error",
      "@tanstack/query/prefer-query-options": "error",
    },
    overrides: [
      {
        files: ["apps/*/src/**", "packages/core/src/**"],
        excludeFiles: ["apps/keycloak-theme/src/**"],
        rules: {
          "markup/components-only": "error",
          "markup/layout-only": "error",
          "markup/confirm-after-answer": "error",
        },
      },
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
        files: ["apps/*/src/**", "packages/{auth,core}/src/**"],
        rules: {
          "oxc/no-barrel-file": ["error", { threshold: 0 }],
          "react/jsx-no-literals": ["error", noLiterals],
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
        files: ["apps/*/src/routes/**"],
        rules: {
          "unicorn/filename-case": "off",
          "no-restricted-exports": [
            "error",
            {
              restrictDefaultExports: { direct: true },
              restrictedNamedExportsPattern: anyNameButRoute,
            },
          ],
          ...importRules("route"),
        },
      },
      {
        files: ["apps/*/src/router.tsx"],
        rules: importRules("route"),
      },
      {
        files: ["apps/*/src/routes/**/*.ts"],
        rules: importRules("route", "server"),
      },
      {
        files: ["apps/*/src/routes/**/-*", "apps/*/src/routes/**/-*/**"],
        rules: { "no-restricted-exports": "off" },
      },
      {
        files: ["apps/*/src/{components,features,lib}/**/index.{ts,tsx}"],
        rules: {
          "no-restricted-exports": [
            "error",
            { restrictedNamedExportsPattern: ".*" },
          ],
        },
      },
      {
        files: ["packages/ui/src/components/**"],
        rules: {
          "react/jsx-no-literals": ["error", noLiterals],
          "markup/no-own-text": "error",
        },
      },
      {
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
        files: ["apps/keycloak-theme/src/**"],
        rules: importRules("theme"),
      },
      {
        files: ["apps/keycloak-theme/src/login/{KcPage.tsx,KcContext.ts}"],
        rules: { "unicorn/filename-case": "off" },
      },
      {
        files: ["apps/web/scripts/**"],
        rules: { "eslint/no-console": "off" },
      },
      {
        files: [
          "apps/*/src/env.server.ts",
          "packages/{auth,core}/src/env.server.ts",
        ],
        rules: { "node/no-process-env": "off" },
      },
      {
        files: [
          "apps/*/src/lib/**/*.server.ts",
          "apps/*/src/lib/**/__tests__/**",
          "apps/*/src/__tests__/**",
          "packages/{auth,core}/src/**/*.server.ts",
          "packages/{auth,core}/src/**/__tests__/**",
        ],
        rules: importRules("shared", "server"),
      },
      {
        files: [
          "packages/auth/src/{functions,session}.ts",
          "packages/core/src/theme/functions.ts",
        ],
        rules: importRules("shared", "functions"),
      },
      {
        files: [
          "apps/*/src/server.ts",
          "packages/core/src/request/middleware.ts",
        ],
        rules: importRules("shared", "server"),
      },
      {
        files: ["packages/core/src/theme/queries.ts"],
        rules: importRules("shared", "queries"),
      },
      {
        files: ["apps/*/src/features/*/*"],
        rules: importRules("feature"),
      },
      {
        files: ["apps/*/src/features/*/*/**"],
        rules: importRules("featureFolder"),
      },
      {
        files: ["apps/*/src/features/*/*/*/**"],
        rules: importRules("featureSubfolder"),
      },
      {
        files: ["apps/*/src/features/*/__tests__/**"],
        rules: importRules("featureFolder", "server"),
      },
      {
        files: ["apps/*/src/features/*/functions.ts"],
        rules: importRules("feature", "functions"),
      },
      {
        files: ["apps/*/src/features/*/server.ts"],
        rules: importRules("feature", "server"),
      },
      {
        files: ["apps/*/src/features/*/queries.ts"],
        rules: importRules("feature", "queries"),
      },
    ],
  },
  staged: { "*": "vp check --fix" },
})
