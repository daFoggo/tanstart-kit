import { definePlugin, defineRule } from "vite-plus/lint/plugins"
import type { ESTree } from "vite-plus/lint/plugins"

const STRUCTURE = new Set(["html", "head", "title", "body", "noscript", "div"])

const COMPONENTS = {
  "Page and PageHeading, FrameTitle, CardTitle or EmptyTitle":
    "h1 h2 h3 h4 h5 h6 main",
  "CardDescription, ItemDescription, EmptyDescription, AlertDescription or FieldDescription":
    "p span strong small em b i",
  Button: "button",
  "Link inside a component, or ButtonLink": "a",
  "useAppForm for a form that saves, Form for a search": "form",
  "TextField from useAppForm, or Input": "input",
  "NativeSelect or Select": "select option optgroup",
  Textarea: "textarea",
  FieldLabel: "label",
  "FieldSet and FieldLegend": "fieldset legend",
  "Table and its parts": "table thead tbody tfoot tr th td caption",
  "ItemGroup and Item": "ul ol li dl dt dd",
  Card: "section article aside header footer",
  "Pagination, Breadcrumb or NavigationMenu": "nav",
  "an icon from @tabler/icons-react": "svg path",
  "Avatar or AspectRatio": "img picture video",
  Separator: "hr",
  "CodeBlock or Kbd": "code pre kbd",
  "Spinner, Progress or Alert": "output progress meter",
  Dialog: "dialog",
  Accordion: "details summary",
}
const REPLACEMENT = new Map(
  Object.entries(COMPONENTS).flatMap(([use, tags]) =>
    tags.split(" ").map((tag) => [tag, use] as const)
  )
)

const VARIANTS = /^(?:[\w@/-]+(?:\[[^\]]*\])?(?:\/[\w-]+)?:)*/
const LAYOUT =
  /^-?(?:(?:inline-)?(?:flex|grid|block)|inline|contents|hidden|flow-root|static|relative|absolute|fixed|sticky|isolate|@container|(?:flex|grow|shrink|basis|order|grid|col|row|auto-cols|auto-rows|gap|space|items|justify|content|self|place|[pm][xytrblse]?|w|h|size|min-w|min-h|max-w|max-h|aspect|inset(?!-(?:ring|shadow))|top|right|bottom|left|start|end|z|overflow|overscroll|translate|scroll-[mp][xytrblse]?)-\S+|grow|shrink)$/

const isLayout = (name: string) => LAYOUT.test(name.replace(VARIANTS, ""))

export const componentsOnly = defineRule({
  meta: {
    type: "problem",
    messages: {
      raw: "Apps compose, packages/ui draws. Replace <{{tag}}> with {{use}} from packages/ui. If nothing there fits, add the component there.",
    },
  },
  create: ({ report }) => {
    const check = (tag: string, node: ESTree.Node) => {
      if (STRUCTURE.has(tag) || !/^[a-z]/.test(tag)) return
      const use = REPLACEMENT.get(tag) ?? "a component"
      report({ node, messageId: "raw", data: { tag, use } })
    }
    return {
      JSXOpeningElement({ name }) {
        if (name.type === "JSXIdentifier") check(name.name, name)
      },
      CallExpression({ callee, arguments: [first] }) {
        const called =
          callee.type === "MemberExpression" ? callee.property : callee
        if (
          called.type === "Identifier" &&
          called.name === "createElement" &&
          first?.type === "Literal" &&
          typeof first.value === "string"
        ) {
          check(first.value, first)
        }
      },
    }
  },
})

export const layoutOnly = defineRule({
  meta: {
    type: "problem",
    messages: {
      look: "`{{name}}` gives <{{tag}}> a look. Only layout is allowed here: flex, grid, gap, size, margin, padding, position. Use a component from packages/ui, or add a variant there.",
      dynamic:
        "Write the layout classes of <{{tag}}> as plain text. For the look of a button on a link, use ButtonLink.",
      style: "Use layout classes on <{{tag}}>, not `style`.",
    },
  },
  create: ({ report }) => ({
    JSXSpreadAttribute(node) {
      const { parent } = node
      if (parent.type !== "JSXOpeningElement") return
      if (parent.name.type !== "JSXIdentifier") return
      const tag = parent.name.name
      if (tag === "div" || tag === "body") {
        report({ node, messageId: "dynamic", data: { tag } })
      }
    },
    JSXAttribute(node) {
      const { name, value, parent } = node
      if (parent.type !== "JSXOpeningElement") return
      if (parent.name.type !== "JSXIdentifier") return
      const tag = parent.name.name
      if (!["div", "body", "Link"].includes(tag)) return
      if (
        name.name === "activeProps" ||
        name.name === "inactiveProps" ||
        name.name === "dangerouslySetInnerHTML"
      ) {
        report({ node, messageId: "dynamic", data: { tag } })
      }
      if (name.name === "style") {
        report({ node, messageId: "style", data: { tag } })
      }
      if (name.name !== "className") return
      const content =
        value?.type === "JSXExpressionContainer" ? value.expression : value
      const branches =
        content?.type === "ConditionalExpression"
          ? [content.consequent, content.alternate]
          : [content]
      for (const branch of branches) {
        const text =
          branch?.type === "TemplateLiteral" && branch.expressions.length === 0
            ? branch.quasis[0]?.value.raw
            : branch?.type === "Literal"
              ? branch.value
              : undefined
        if (typeof text !== "string") {
          report({ node, messageId: "dynamic", data: { tag } })
          continue
        }
        for (const wrong of text.split(/\s+/).filter(Boolean)) {
          if (!isLayout(wrong)) {
            report({ node, messageId: "look", data: { tag, name: wrong } })
          }
        }
      }
    },
  }),
})

const TEXT_NAME =
  /^(?:aria-label|aria-roledescription|alt|description|placeholder|text|title|(?:\w+L|l)abel)$/
const hasWords = (node: ESTree.Node | null | undefined) =>
  node?.type === "TemplateLiteral"
    ? node.quasis.some(({ value }) => /\p{L}/u.test(value.raw))
    : node?.type === "Literal" &&
      typeof node.value === "string" &&
      /\p{L}/u.test(node.value)

export const noOwnText = defineRule({
  meta: {
    type: "problem",
    messages: {
      text: "packages/ui holds no text, because an app has several languages. Make it a required property.",
    },
  },
  create: ({ report }) => {
    const check = (node: ESTree.Node) => {
      if (node.type === "ConditionalExpression") {
        check(node.consequent)
        check(node.alternate)
      } else if (node.type === "LogicalExpression") {
        check(node.left)
        check(node.right)
      } else if (hasWords(node)) report({ node, messageId: "text" })
    }
    return {
      JSXExpressionContainer({ expression, parent }) {
        const isText =
          parent.type !== "JSXAttribute" ||
          (parent.name.type === "JSXIdentifier" &&
            TEXT_NAME.test(parent.name.name))
        if (isText) check(expression)
      },
      AssignmentPattern({ left, right }) {
        if (left.type === "Identifier" && TEXT_NAME.test(left.name)) {
          check(right)
        }
      },
    }
  },
})

const nameOf = (node: ESTree.Node) =>
  node.type === "Property" && node.key.type === "Identifier"
    ? node.key.name
    : undefined

export const confirmAfterAnswer = defineRule({
  meta: {
    type: "problem",
    messages: {
      early:
        "onSubmit also runs after onSubmitAsync met a failure that names no field, so this can confirm a save that failed. Confirm it in onSubmitAsync, after the awaited save, or in the onSuccess of the mutation.",
    },
  },
  create: ({ report }) => ({
    CallExpression(node) {
      const { callee, arguments: given } = node
      if (callee.type !== "MemberExpression") return
      if (callee.object.type !== "Identifier") return
      if (callee.object.name !== "toast") return
      const [options] = given
      const isSuccess =
        options?.type === "ObjectExpression" &&
        options.properties.some(
          (item) =>
            nameOf(item) === "type" &&
            item.type === "Property" &&
            item.value.type === "Literal" &&
            item.value.value === "success"
        )
      if (!isSuccess) return
      let part: ESTree.Node | null = node
      while (part && nameOf(part) !== "onSubmit") {
        if (nameOf(part) === "onSuccess") return
        part = part.parent
      }
      const form = part?.parent
      if (form?.type !== "ObjectExpression") return
      const sendsBefore = form.properties.some(
        (item) =>
          item.type === "Property" &&
          nameOf(item) === "validators" &&
          item.value.type === "ObjectExpression" &&
          item.value.properties.some((rule) => nameOf(rule) === "onSubmitAsync")
      )
      if (sendsBefore) report({ node, messageId: "early" })
    },
  }),
})

export default definePlugin({
  meta: { name: "markup" },
  rules: {
    "components-only": componentsOnly,
    "layout-only": layoutOnly,
    "no-own-text": noOwnText,
    "confirm-after-answer": confirmAfterAnswer,
  },
})
