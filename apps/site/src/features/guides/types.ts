export type Node =
  | string
  | ["p" | "blockquote" | "strong" | "em" | "text", Node[]]
  | ["heading", 2 | 3 | 4, string, Node[]]
  | ["list", "ol" | "ul" | "checks", Node[][]]
  | ["table", Node[][], Node[][][]]
  | ["pre", string, Colored[][]]
  | ["code", string]
  | ["guide", string, string, Node[]]
  | ["a", string, Node[]]

export type Colored = [text: string, light: string, dark: string]

export type GuideName = { name: string; title: string }

export type Heading = { id: string; title: string; isInner: boolean }

export type Guide = GuideName & {
  description: string
  contents: Heading[]
  body: Node[]
}

export type Part = {
  name: string
  guide: string
  id: string
  title: string
  text: string
}
