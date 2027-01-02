import { LOGIN_THEME_PAGE_IDS } from "keycloakify/bin/shared/constants"
import { act } from "react"
import { createRoot } from "react-dom/client"
import type { Root } from "react-dom/client"
import { afterEach, beforeEach, expect, test, vi } from "vite-plus/test"

import { KcPage, loadPage } from "../KcPage"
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

// why: React reads setTimeout once, when it loads, and holds a shown Suspense fallback for 300 ms with it, https://react.dev/reference/react/Suspense
const timers = vi.hoisted(() => vi.spyOn(globalThis, "setTimeout"))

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

const SLOW_IMPORT = { timeout: 20_000 }
vi.setConfig({ testTimeout: 30_000 })

let root: Root | undefined

function close() {
  root?.unmount()
  document.head.replaceChildren()
  document.body.replaceChildren()
}

async function render(...page: Parameters<typeof mockPage>) {
  const Page = await loadPage(page[0])
  close()
  const container = document.body.appendChild(document.createElement("div"))
  root = createRoot(container)
  root.render(<KcPage kcContext={mockPage(...page)} Page={Page} />)
}

async function open(...page: Parameters<typeof mockPage>) {
  vietnameseFile.arrive?.()
  await render(...page)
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

const knownData = (id: (typeof LOGIN_THEME_PAGE_IDS)[number]) => ({
  ...(id === "info.ftl" && { messageHeader: undefined }),
  ...(id === "saml-post-form.ftl" && { samlPost: { url: "/saml" } }),
  ...(id === "frontchannel-logout.ftl" && { logout: { clients: [] } }),
})

const PAGES = LOGIN_THEME_PAGE_IDS.flatMap((id) =>
  ["en", "vi"].map((language) => [id, language] as const)
)

test("a Vietnamese page shows nothing until its texts are here", async () => {
  await act(() => render("login.ftl", "vi"))
  expect(texts()).toEqual([])
  await open("login.ftl", "vi")
  expect(texts()).toContain("Mật khẩu")
})

test.each(PAGES)("%s, %s: shows without a wait", async (id, language) => {
  timers.mockClear()
  await open(id, language, knownData(id))
  const waits = timers.mock.calls.map(([, delay = 0]) => delay)
  expect(waits.filter((delay) => delay > 0)).toEqual([])
})

test.each(LOGIN_THEME_PAGE_IDS)(
  "%s has our card, a heading and no text of its own",
  async (id) => {
    const known = knownData(id)
    await open(id, "en", known)
    expect(document.querySelectorAll("link[rel=stylesheet]")).toHaveLength(0)
    expect(document.querySelectorAll("[data-slot=card]")).toHaveLength(1)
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
  }, SLOW_IMPORT)
  expect(field.hasAttribute("aria-describedby")).toBe(false)
  // why: the form listens from an effect, and what it gets before that runs is never shown, https://react.dev/reference/react/useEffect#caveats
  await vi.waitFor(() => {
    field.focus()
    field.value = "nonsense"
    field.dispatchEvent(new Event("input", { bubbles: true }))
    field.blur()
    const id = field.getAttribute("aria-describedby") ?? ""
    expect(document.getElementById(id)?.textContent).toMatch(/\S/)
  }, SLOW_IMPORT)
})

const WRONG_WORDS = /[«»]|click here|\blog(ging|ged)? ?(in|out)\b|nhấp vào đây/i

test.each(PAGES)(
  "%s, %s: the next step is a button with its name",
  async (id, language) => {
    await open(id, language, knownData(id))
    expect(texts().filter((text) => WRONG_WORDS.test(text))).toEqual([])
    const wayBackInTheCard = Array.from(
      document.querySelectorAll("[data-slot=card] a:not([data-slot])")
    ).filter(
      (link) =>
        /^(back|quay lại)/i.test(link.textContent.trim()) &&
        !link.closest("#kc-register-form #kc-form-options")
    )
    expect(wayBackInTheCard).toEqual([])
    const narrow = Array.from(document.querySelectorAll(".kcButtonClass"))
      .filter((button) => !button.classList.contains("w-full"))
      .map((button) => button.outerHTML)
    expect(narrow).toEqual([])
    expect(document.querySelector("h1")?.textContent).toMatch(/\S/)
  }
)

test.each([
  ["register.ftl", "/login"],
  ["login-reset-password.ftl", "/login"],
  ["logout-confirm.ftl", "/app"],
] as const)("%s has its way back below the card", async (id, href) => {
  await open(id, "en", {
    url: { loginUrl: "/login" },
    client: { baseUrl: "/app" },
    logoutConfirm: { code: "123", skipLink: false },
  })
  const back = document.querySelector("main > a[href]")
  expect(back?.getAttribute("href")).toBe(href)
  expect(back?.closest("[data-slot=card]")).toBeNull()
})

test("a logout without an app has no way back", async () => {
  await open("logout-confirm.ftl", "en", {
    client: { baseUrl: "/app" },
    logoutConfirm: { code: "123", skipLink: true },
  })
  expect(document.querySelector('[href="/app"]')).toBeNull()
})

test("a logout without a client still shows its button", async () => {
  await open("logout-confirm.ftl", "en", {
    client: null,
    logoutConfirm: { code: "123", skipLink: false },
  })
  expect(document.querySelector("[name=confirmLogout]")).not.toBeNull()
})

test("each passkey is listed with its name beside its picture", async () => {
  await open("webauthn-authenticate.ftl", "en", {
    shouldDisplayAuthenticators: true,
    authenticators: {
      authenticators: ["Laptop", "Phone"].map((label) => ({
        credentialId: label,
        label,
        createdAt: "1 May 2026",
        transports: { iconClass: "x" },
      })),
    },
  })
  const names = Array.from(
    document.querySelectorAll("[id^=kc-webauthn-authenticator-label]")
  )
  expect(names.map((name) => name.textContent)).toEqual(["Laptop", "Phone"])
  expect(names.filter((name) => name.closest(".kc-icon"))).toEqual([])
})

test("a button that waits for a choice looks disabled", async () => {
  await open("login-recovery-authn-code-config.ftl", "en")
  const button = document.querySelector("#saveRecoveryAuthnCodesBtn")
  expect(button?.matches(":disabled")).toBe(true)
  expect(button?.classList.contains("disabled:opacity-50")).toBe(true)
})

test("a forgotten password is explained before its field", async () => {
  await open("login-reset-password.ftl", "en")
  const explanation = Array.from(document.querySelectorAll("p")).find((p) =>
    p.textContent.startsWith("Enter your username")
  )
  const field = document.querySelector("#username")
  expect(field && explanation?.compareDocumentPosition(field)).toBe(
    Node.DOCUMENT_POSITION_FOLLOWING
  )
  expect(document.querySelector("[type=submit]")?.textContent).toBe(
    "Send instructions"
  )
})

test.each([
  "delete-credential.ftl",
  "delete-account-confirm.ftl",
  "login-reset-otp.ftl",
] as const)("%s warns with the color of its button", async (id) => {
  await open(id, "en")
  const button = document.querySelector("[type=submit]")
  expect(button?.className).toContain("text-destructive")
})

test.each(["info.ftl", "error.ftl"] as const)(
  "%s says its message once",
  async (id) => {
    await open(id, "en", {
      messageHeader: undefined,
      message: { type: "info", summary: "Your account is ready." },
    })
    expect(
      texts().filter((text) => text === "Your account is ready.")
    ).toHaveLength(1)
  }
)

test("a message without a title keeps what the person must do", async () => {
  await open("info.ftl", "en", {
    messageHeader: undefined,
    requiredActions: ["UPDATE_PASSWORD"],
  })
  expect(document.querySelector("li")?.textContent).toMatch(/password/i)
})

const REPLACED = [
  ["login-reset-password.ftl", "LoginResetPassword"],
  ["login-page-expired.ftl", "LoginPageExpired"],
  ["login-verify-email.ftl", "LoginVerifyEmail"],
  ["login-idp-link-email.ftl", "LoginIdpLinkEmail"],
  ["login-idp-link-confirm-override.ftl", "LoginIdpLinkConfirmOverride"],
  ["logout-confirm.ftl", "LogoutConfirm"],
  ["info.ftl", "Info"],
  ["error.ftl", "Error"],
  ["login-reset-otp.ftl", "LoginResetOtp"],
  ["info.ftl", "Info", { skipLink: true }],
  ["info.ftl", "Info", { pageRedirectUri: "/next" }],
  ["info.ftl", "Info", { actionUri: undefined }],
  ["error.ftl", "Error", { skipLink: true }],
  ["logout-confirm.ftl", "LogoutConfirm", { client: {} }],
] as const

const NOT_COMPARED = ["login-recovery-authn-code-config"]

test("each page of our own is compared with the page of Keycloakify", () => {
  const own = Object.keys(import.meta.glob("../pages/*.tsx")).map((path) =>
    path.replace("../pages/", "").replace(".tsx", "")
  )
  const compared = REPLACED.map(([id]) => id.replace(".ftl", ""))
  expect(new Set([...compared, ...NOT_COMPARED])).toEqual(new Set(own))
})

function sent() {
  const links = Array.from(
    document.querySelectorAll("a[href]:not([hreflang])"),
    (link) => link.getAttribute("href")
  )
  const forms = Array.from(document.forms, (form) => ({
    address: form.getAttribute("action"),
    method: form.method.toLowerCase(),
    fields: Array.from(
      form.querySelectorAll<HTMLInputElement | HTMLButtonElement>("[name]"),
      ({ name, value }) => `${name}=${value}`
    ).toSorted(),
  }))
  return { links, forms }
}

test.each(REPLACED)(
  "%s sends what the page of Keycloakify sends: %s %o",
  async (id, stock, state?: object) => {
    const data = {
      client: { baseUrl: "/app" },
      logoutConfirm: { code: "123", skipLink: false },
      ...state,
    }
    await open(id, "en", data)
    const ours = sent()
    const { default: StockPage } = await import(
      `../../../node_modules/keycloakify/login/pages/${stock}.js`
    )
    close()
    root = createRoot(document.body.appendChild(document.createElement("div")))
    root.render(
      <KcPage kcContext={mockPage(id, "en", data)} Page={StockPage} />
    )
    await vi.waitFor(() => {
      expect(
        document.querySelector(
          ".instruction, .kcLabelWrapperClass, .kcInfoAreaWrapperClass, #confirmOverride"
        )
      ).not.toBeNull()
    }, SLOW_IMPORT)
    const links = new Set(sent().links)
    expect(new Set(ours.links)).toEqual(links)
    expect(ours.forms).toEqual(sent().forms)
  }
)
