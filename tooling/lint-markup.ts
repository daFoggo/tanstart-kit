import { definePlugin, defineRule } from "vite-plus/lint/plugins"
import type { ESTree } from "vite-plus/lint/plugins"

const COMPONENTS = {
  Button: "button",
  "useAppForm for a form that saves, Form for a search": "form",
  "TextField from useAppForm, or Input": "input",
  "NativeSelect or Select": "select option optgroup",
  Textarea: "textarea",
  FieldLabel: "label",
  "FieldSet and FieldLegend": "fieldset legend",
  "Table and its parts": "table thead tbody tfoot tr th td caption",
  "Avatar or AspectRatio": "img picture video",
  "Dialog or AlertDialog": "dialog",
  "Page, which holds the only main and the skip link": "main",
}
const REPLACEMENT = new Map(
  Object.entries(COMPONENTS).flatMap(([use, tags]) =>
    tags.split(" ").map((tag) => [tag, use] as const)
  )
)

export const componentsOnly = defineRule({
  meta: {
    type: "problem",
    messages: {
      raw: "Replace <{{tag}}> with {{use}} from packages/ui, or add it with shadcn: it carries the focus, the name and the scrolling.",
    },
  },
  create: ({ report }) => {
    const check = (tag: string, node: ESTree.Node) => {
      const use = REPLACEMENT.get(tag)
      if (use) report({ node, messageId: "raw", data: { tag, use } })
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

export const waitForWrite = defineRule({
  meta: {
    type: "problem",
    messages: {
      early:
        "This does not wait for the answer, so the form takes the next Enter before the button is disabled and sends again. Return mutateAsync(…).catch(() => undefined): the form then waits for the answer.",
    },
  },
  create: ({ report }) => ({
    CallExpression(node) {
      const { callee } = node
      const called =
        callee.type === "MemberExpression" ? callee.property : callee
      if (called.type !== "Identifier") return
      if (called.name !== "mutate") {
        if (called.name !== "mutateAsync") return
        let sent: ESTree.Node = node
        while (
          sent.parent.type === "MemberExpression" ||
          (sent.parent.type === "CallExpression" && sent.parent.callee === sent)
        ) {
          sent = sent.parent
        }
        const isDropped =
          sent.parent.type === "ExpressionStatement" ||
          sent.parent.type === "UnaryExpression"
        if (!isDropped) return
      }
      let part: ESTree.Node | null = node
      while (part && nameOf(part) !== "onSubmit") part = part.parent
      if (part) report({ node, messageId: "early" })
    },
  }),
})

export const mergeVariants = defineRule({
  meta: {
    type: "problem",
    messages: {
      bare: "Wrap it in cn(), as the stock Button does: buttonVariants returns the classes of the base and of the variant, and border-transparent of the base hides the border of an outline button.",
    },
  },
  create: ({ report }) => ({
    CallExpression(node) {
      const { callee, arguments: given, parent } = node
      if (callee.type !== "Identifier" || callee.name !== "buttonVariants")
        return
      const isMerged =
        parent.type === "CallExpression" &&
        parent.callee.type === "Identifier" &&
        parent.callee.name === "cn"
      if (given.length > 0 && !isMerged) report({ node, messageId: "bare" })
    },
  }),
})

export const noReload = defineRule({
  meta: {
    type: "problem",
    messages: {
      reload:
        "This address loads the whole page again and drops the language. Use Link, or localizeHref for the other app.",
    },
  },
  create: ({ report }) => ({
    JSXOpeningElement({ name, attributes }) {
      if (name.type !== "JSXIdentifier" || name.name !== "a") return
      const isFile = attributes.some(
        (attribute) =>
          attribute.type === "JSXAttribute" &&
          attribute.name.name === "download"
      )
      if (isFile) return
      for (const attribute of attributes) {
        if (
          attribute.type !== "JSXAttribute" ||
          attribute.name.name !== "href" ||
          !attribute.value
        )
          continue
        const value =
          attribute.value.type === "JSXExpressionContainer"
            ? attribute.value.expression
            : attribute.value
        const address =
          value.type === "TemplateLiteral"
            ? value.quasis[0]?.value.raw
            : value.type === "Literal" && value.value
        if (typeof address === "string" && /^\/(?!\/|auth\/)/.test(address)) {
          report({ node: attribute, messageId: "reload" })
        }
      }
    },
  }),
})

export default definePlugin({
  meta: { name: "markup" },
  rules: {
    "merge-variants": mergeVariants,
    "no-reload": noReload,
    "components-only": componentsOnly,
    "no-own-text": noOwnText,
    "confirm-after-answer": confirmAfterAnswer,
    "wait-for-write": waitForWrite,
  },
})
