import { deleteCookie, getCookies } from "@tanstack/react-start/server"
import { auth } from "@workspace/auth/instance"
import { safeReturnTo } from "@workspace/auth/return-to"
import { z } from "zod/mini"

import { errorPage } from "@/lib/error-page"
import { samplePassword, samplePeople } from "@/lib/sample-people"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"

export function clearSample() {
  for (const name of Object.keys(getCookies())) {
    // why: deleteCookie throws on a space or a non-ASCII byte in a name, https://github.com/unjs/cookie-es
    if (/^(personal|sample)-[!-:<>-~]*$/.test(name)) {
      deleteCookie(name, { path: "/" })
    }
  }
}

const loginSchema = z.object({
  as: z.catch(z.enum(["admin", "member"]), "admin"),
  redirect: z.optional(z.string()),
  second: z.optional(z.string()),
})

const hidden = { "Cache-Control": "no-store", "X-Robots-Tag": "noindex" }

const go = (to: string) =>
  new Response(null, { status: 303, headers: { Location: to, ...hidden } })

export async function signInSample(request: Request) {
  const asked = loginSchema.parse(
    Object.fromEntries(new URL(request.url).searchParams)
  )
  const query = new URLSearchParams({ as: asked.as })
  if (asked.redirect) query.set("redirect", asked.redirect)
  const again = `${localizeHref("/login")}?${query.toString()}`
  if (!asked.second) {
    const { email } = samplePeople[asked.as]
    await auth.signIn("password", { email, password: samplePassword })
    return go(`${again}&second=1`)
  }
  if (await auth.load()) {
    return go(
      safeReturnTo(asked.redirect || localizeHref("/examples/projects"))
    )
  }
  const page = errorPage({
    status: 400,
    request,
    homeHref: again.replaceAll("&", "&amp;"),
    texts: {
      badUrlTitle: m.cookies_title(),
      badUrlText: m.cookies_text(),
      home: m.error_retry(),
    },
  })
  page.headers.set("X-Robots-Tag", "noindex")
  return page
}
