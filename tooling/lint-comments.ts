import { definePlugin, defineRule } from "vite-plus/lint/plugins"

const EXPLAINED = /^\s*(shortcut: *\S|open to guests: *\S|why:.*https:\/\/\w)/
const SUPPRESSION = /^\s*(oxlint|eslint)-disable/
const DIRECTIVE =
  /^\s*(@ts-expect-error|@vitest-environment|[@#]__\w+__|(oxlint|eslint)-enable|\/ *<reference)\b/

export const whyOnly = defineRule({
  meta: {
    type: "suggestion",
    messages: {
      unexplained:
        "Delete it, or say it in code: a better name, a type, or a test that fails without this line. If it excuses a workaround, fix the cause. Only a fault outside this repo stays, with its source on the same line: `why: <reason>, https://…`.",
      noReason:
        "Fix what the rule found. If the rule is wrong here, add the reason: `-- <reason>`.",
    },
  },
  create: ({ sourceCode, report }) => ({
    Program() {
      let explainedLine = -1
      for (const comment of sourceCode.getAllComments()) {
        if (comment.type === "Shebang") continue
        const { start, end } = comment.loc
        const ownLine = !sourceCode.lines[start.line - 1]
          ?.slice(0, start.column)
          .trim()
        const continues =
          comment.type === "Line" && ownLine && start.line === explainedLine + 1

        if (SUPPRESSION.test(comment.value)) {
          if (!/ -- \S/.test(comment.value)) {
            report({ loc: comment.loc, messageId: "noReason" })
          }
        } else if (continues || EXPLAINED.test(comment.value)) {
          explainedLine = comment.type === "Line" && ownLine ? end.line : -1
        } else if (!DIRECTIVE.test(comment.value)) {
          report({ loc: comment.loc, messageId: "unexplained" })
        }
      }
    },
  }),
})

export default definePlugin({
  meta: { name: "comments" },
  rules: { "why-only": whyOnly },
})
