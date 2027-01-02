import { RuleTester } from "vite-plus/lint/plugins-dev"
import { describe, it } from "vite-plus/test"

import { whyOnly } from "../lint-comments"

RuleTester.describe = describe
RuleTester.it = it

const unexplained = [{ messageId: "unexplained" }]
const noReason = [{ messageId: "noReason" }]

new RuleTester({
  languageOptions: { parserOptions: { lang: "tsx" } },
}).run("why-only", whyOnly, {
  valid: [
    "#!/usr/bin/env node\nrun()",
    "run() // why: Safari drops the cookie, https://webkit.org/b/1",
    "// why: https://webkit.org/b/1 drops the cookie,\n// so set it twice\nrun()",
    "const a = <p>{/* why: skipped when empty, https://webkit.org/b/1 */}</p>",
    "// open to guests: it reads a setting of this browser\nrun()",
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
    { code: "// why: the provider rejects a path\nrun()", errors: unexplained },
    { code: "// why: see http://localhost:3000\nrun()", errors: unexplained },
    { code: "// why: see https://\nrun()", errors: unexplained },
    { code: "// TODO: later\nrun()", errors: unexplained },
    { code: "const a = <p>{/* the name */}</p>", errors: unexplained },
    {
      code: "// adds\n// the numbers\nrun()",
      errors: [...unexplained, ...unexplained],
    },
    { code: "// why: https://a.b\n\n// adds\nrun()", errors: unexplained },
    { code: "a() // why: https://a.b\nb() // adds", errors: unexplained },
    { code: "// why: https://a.b\nb() // adds", errors: unexplained },
    { code: "// oxlint-disable-next-line no-console\nrun()", errors: noReason },
    { code: "/* eslint-disable */\nrun()", errors: noReason },
  ],
})
