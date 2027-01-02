import type { Colored } from "@/components/code"

export type ExampleName =
  | "projects"
  | "users"
  | "account"
  | "preferences"
  | "sign-in"
  | "errors"

export type Source = { path: string; text: string; lines: Colored[][] }
