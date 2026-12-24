import { RuleTester } from "vite-plus/lint/plugins-dev"
import { describe, it } from "vite-plus/test"

import plugin from "./lint-comments"

RuleTester.describe = describe
RuleTester.it = it

const unexplained = [{ messageId: "unexplained" }]
const noReason = [{ messageId: "noReason" }]

new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
}).run("why-only", plugin.rules["why-only"], {
  valid: [
    "#!/usr/bin/env node\nrun()",
    "const url = 'https://example.com' // why: the provider rejects a path",
    "// why: one client per request,\n// or visitors would share data\nrun()",
    "/* why: Safari drops the cookie otherwise */ run()",
    "const a = <p>{/* why: screen readers skip an empty cell */}</p>",
    "// shortcut: one server only, use Redis when there are two\nrun()",
    "// oxlint-disable-next-line no-console -- the CLI prints its address\nrun()",
    "// @ts-expect-error the types miss this option\nrun()",
    "// @vitest-environment node\nrun()",
    '/// <reference types="vite/client" />\nrun()',
    "const a = /* @__PURE__ */ run()",
  ],
  invalid: [
    { code: "// adds the numbers\nrun()", errors: unexplained },
    { code: "run() // adds the numbers", errors: unexplained },
    { code: "/** Adds the numbers. */\nrun()", errors: unexplained },
    { code: "// why:\nrun()", errors: unexplained },
    { code: "// TODO: later\nrun()", errors: unexplained },
    { code: "const a = <p>{/* the name */}</p>", errors: unexplained },
    {
      code: "// adds\n// the numbers\nrun()",
      errors: [...unexplained, ...unexplained],
    },
    { code: "// why: a\n\n// adds\nrun()", errors: unexplained },
    { code: "a() // why: a\nb() // adds", errors: unexplained },
    { code: "// why: a\nb() // adds", errors: unexplained },
    { code: "// oxlint-disable-next-line no-console\nrun()", errors: noReason },
    { code: "/* eslint-disable */\nrun()", errors: noReason },
  ],
})
