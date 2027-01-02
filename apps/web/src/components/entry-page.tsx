import { Page } from "@workspace/ui/custom/page"
import type { ReactNode } from "react"

import { LanguageSwitch } from "./language-switch"
import { ThemeSwitch } from "./theme-switch"

export function EntryPage({ children }: { children: ReactNode }) {
  return (
    <>
      <header className="flex flex-wrap justify-end gap-2 p-4">
        <LanguageSwitch />
        <ThemeSwitch />
      </header>
      <Page className="items-center justify-center">{children}</Page>
    </>
  )
}
