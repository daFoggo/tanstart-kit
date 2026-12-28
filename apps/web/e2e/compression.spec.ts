import { expect, test } from "@playwright/test"
import type { APIRequestContext } from "@playwright/test"

const TOO_SMALL_TO_COMPRESS = 1024

async function filesOf(request: APIRequestContext, path: string) {
  const html = await (await request.get(path)).text()
  const files = new Set(html.match(/\/[\w/-]*assets\/[^"]+\.(?:css|js)/g))
  const answers = await Promise.all(
    [...files].map(async (file) => {
      const answer = await request.get(file, {
        headers: { "Accept-Encoding": "br" },
      })
      expect(answer.status(), file).toBe(200)
      const { length } = await answer.body()
      return { file, length, encoding: answer.headers()["content-encoding"] }
    })
  )
  const large = answers.filter(({ length }) => length >= TOO_SMALL_TO_COMPRESS)
  expect(large.some(({ file }) => file.endsWith(".css"))).toBe(true)
  expect(large.some(({ file }) => file.endsWith(".js"))).toBe(true)
  return large
}

test("web sends its own scripts and styles compressed", async ({ request }) => {
  for (const { file, encoding } of await filesOf(request, "/")) {
    expect(encoding, file).toBe("br")
  }
})

test("the files of the dashboard leave web unpacked: the proxy in front compresses them", async ({
  request,
}) => {
  for (const { file, encoding } of await filesOf(
    request,
    "/dashboard/no-such-page"
  )) {
    expect(file).toMatch(/^\/dashboard\//)
    expect(encoding, file).toBeUndefined()
  }
})
