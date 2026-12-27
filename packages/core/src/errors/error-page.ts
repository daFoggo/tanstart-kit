const style = `
:root { color-scheme: light dark }
.light { color-scheme: light }
.dark { color-scheme: dark }
body {
  margin: 0 auto;
  max-width: 96rem;
  padding: 4rem 1rem 1rem;
  background: light-dark(oklch(0.991 0 0), oklch(0.173 0 0));
  color: light-dark(oklch(0.205 0 0), oklch(0.965 0 0));
  font: 1rem/1.5 "Inter Variable", sans-serif;
}
h1, p { margin: 0; font: inherit }
a { margin-inline-end: 1rem; color: inherit }
`

export type ErrorPageTexts = {
  title: string
  text: string
  badUrlTitle: string
  badUrlText: string
  notFoundTitle: string
  notFoundText: string
  reference: string
  retry: string
  home: string
}

export const wantsPage = ({ headers }: Request) =>
  headers.get("Accept")?.includes("text/html") ?? false

export function errorPage({
  status,
  request,
  requestId,
  locale,
  homeHref,
  texts,
}: {
  status: number
  request: Request
  requestId?: string
  locale: string
  homeHref: string
  texts: ErrorPageTexts
}) {
  const cookies = request.headers.get("Cookie") ?? ""
  const theme = /(?:^|; *)theme=(light|dark)(?:;|$)/.exec(cookies)?.[1]
  const nonce = btoa(crypto.randomUUID())
  let title = texts.title
  let text = texts.text
  if (status === 400) {
    title = texts.badUrlTitle
    text = texts.badUrlText
  }
  if (status === 404) {
    title = texts.notFoundTitle
    text = texts.notFoundText
  }
  const reference =
    requestId && `<p>${texts.reference} <code>${requestId}</code></p>`
  const retry = status >= 500 && `<a href="">${texts.retry}</a>`

  return new Response(
    `<!doctype html>
<html lang="${locale}"${theme ? ` class="${theme}"` : ""}>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style nonce="${nonce}">${style}</style>
</head>
<body>
<main>
<h1>${title}</h1>
<p>${text}</p>
${reference || ""}
<p>${retry || ""}<a href="${homeHref}">${texts.home}</a></p>
</main>
</body>
</html>`,
    {
      status,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
        "Referrer-Policy": "strict-origin-when-cross-origin",
        "Content-Security-Policy": `default-src 'none'; style-src 'nonce-${nonce}'; img-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
        ...(requestId && { "X-Request-Id": requestId }),
      },
    }
  )
}
