import { LOGIN_THEME_PAGE_IDS } from "keycloakify/bin/shared/constants"
import { act } from "react"
import { createRoot } from "react-dom/client"
import type { Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import KcPage from "../KcPage"
import { mockPage } from "../mock"

const vietnameseFile = vi.hoisted(() => {
  const file: { arrive?: () => void; arrived?: Promise<void> } = {}
  file.arrived = new Promise((resolve) => {
    file.arrive = resolve
  })
  return file
})
vi.mock("../i18n.vi", async (importOriginal) => {
  await vietnameseFile.arrived
  return importOriginal()
})

const MOCK_DATA = new Set([
  "Tanstart",
  "EN",
  "English",
  "VI",
  "Tiếng Việt",
  "Email",
  "Passkey",
  "locale",
  "Acme Incorporated",
  "Northwind Traders",
  "Contoso Labs",
  "shared-services",
  "FreeOTP",
  "Google Authenticator",
  "myApp",
  "myApp2",
  "johndoe",
  "label1",
  "label2",
  "OTP Device 1",
  "OTP Device 2",
  "Backup OTP",
  "CN=John Doe, O=Example Corp, C=US",
  "1: code-123-",
  "2: code-456-",
  "3: code-789-",
  "This is the info message from the Keycloak server (in real environment, this message is localized)",
  "This is the error message from the Keycloak server (in real environment, this message is localized)",
])

const SLOW_IMPORT = { timeout: 4000 }

let root: Root | undefined

function close() {
  root?.unmount()
  document.head.replaceChildren()
  document.body.replaceChildren()
}

function render(...page: Parameters<typeof mockPage>) {
  close()
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  root.render(<KcPage kcContext={mockPage(...page)} />)
}

async function open(...page: Parameters<typeof mockPage>) {
  vietnameseFile.arrive?.()
  render(...page)
  const label = page[1] === "vi" ? "Ngôn ngữ" : "Languages"
  await vi.waitFor(() => {
    expect(document.querySelector(`[aria-label="${label}"]`)).not.toBeNull()
  }, SLOW_IMPORT)
}

beforeEach(() => {
  vi.spyOn(HTMLFormElement.prototype, "requestSubmit").mockReturnValue()
})
afterEach(() => {
  close()
  vi.restoreAllMocks()
})

const accessibleName = (control: Element) =>
  [
    control.getAttribute("aria-label"),
    document.getElementById(control.getAttribute("aria-labelledby") ?? "")
      ?.textContent,
    ...Array.from(
      control instanceof HTMLInputElement ? (control.labels ?? []) : [],
      (label) => label.textContent
    ),
    control.matches("input:is([type=submit], [type=button])")
      ? control.getAttribute("value")
      : control.textContent,
  ].find((name) => name?.trim())

function texts() {
  const found: (string | null)[] = []
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) found.push(walker.currentNode.textContent)
  for (const element of document.body.querySelectorAll("*")) {
    for (const name of ["aria-label", "title", "placeholder", "alt"]) {
      found.push(element.getAttribute(name))
    }
    if (element.matches("input:is([type=submit], [type=button])")) {
      found.push(element.getAttribute("value"))
    }
  }
  return found
    .map((text) => text?.trim() ?? "")
    .filter((text) => /\p{L}{2}/u.test(text))
}

test("a Vietnamese page shows nothing until its texts are here", async () => {
  await act(async () => {
    render("login.ftl", "vi")
    await import("keycloakify/login/pages/Login")
  })
  expect(texts()).toEqual([])
  await open("login.ftl", "vi")
  expect(texts()).toContain("Mật khẩu")
})

test.each(LOGIN_THEME_PAGE_IDS)(
  "%s has our frame, a heading and no text of its own",
  async (id) => {
    const known = {
      ...(id === "info.ftl" && { messageHeader: undefined }),
      ...(id === "saml-post-form.ftl" && { samlPost: { url: "/saml" } }),
      ...(id === "frontchannel-logout.ftl" && { logout: { clients: [] } }),
    }
    await open(id, "en", known)
    expect(document.querySelectorAll("link[rel=stylesheet]")).toHaveLength(0)
    expect(document.querySelectorAll("[data-slot=frame]")).toHaveLength(1)
    expect(document.querySelector("h1, h2")?.textContent).toMatch(/\S/)
    const controls = document.querySelectorAll(
      "a[href], button, input:not([type=hidden]), select, textarea"
    )
    expect(
      Array.from(controls)
        .filter((control) => !accessibleName(control))
        .map((control) => control.outerHTML)
    ).toEqual([])
    const english = texts()
    await open(id, "vi", known)
    const vietnamese = new Set(texts())
    expect(
      english.filter((text) => vietnamese.has(text) && !MOCK_DATA.has(text))
    ).toEqual([])
  }
)

test("ties an error from the server to its fields", async () => {
  await open("login.ftl", "en", {
    messagesPerField: {
      existsError: (name: string) => name === "username",
      getFirstError: () => "Wrong",
    },
  })
  const field = document.querySelector("#username")
  const id = field?.getAttribute("aria-describedby") ?? ""
  expect(document.getElementById(id)?.textContent).toBe("Wrong")
})

test("ties an error that appears while filling in the form", async () => {
  await open("register.ftl", "en")
  const field = await vi.waitFor(() => {
    const found = document.querySelector<HTMLInputElement>("#email")
    if (!found) throw new Error("no field yet")
    return found
  })
  expect(field.hasAttribute("aria-describedby")).toBe(false)
  field.focus()
  field.value = "nonsense"
  field.dispatchEvent(new Event("input", { bubbles: true }))
  field.blur()
  await vi.waitFor(() => {
    const id = field.getAttribute("aria-describedby") ?? ""
    expect(document.getElementById(id)?.textContent).toMatch(/\S/)
  })
})
