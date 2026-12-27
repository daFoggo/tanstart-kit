import "./index.css"

import { createRoot } from "react-dom/client"

import { KcPage } from "./kc.gen"
import { applyTheme } from "./theme"

applyTheme(window.location.search)

async function currentPage() {
  if (import.meta.env.DEV && !window.kcContext) {
    const { mockFromAddress } = await import("./login/mock")
    return mockFromAddress(window.location.search)
  }
  return window.kcContext
}

const kcContext = await currentPage()
const root = document.getElementById("root")
if (kcContext && root) createRoot(root).render(<KcPage kcContext={kcContext} />)
