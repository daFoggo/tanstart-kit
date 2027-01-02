export async function readText(request: Request, maxBytes: number) {
  const decoder = new TextDecoder()
  let size = 0
  let read = ""
  // why: Node answers only after a cancelled body has ended, so what is too much stays unread, https://nodejs.org/api/webstreams.html#readablestreamvaluesoptions
  const chunks = request.body?.values({ preventCancel: true }) ?? []
  for await (const chunk of chunks) {
    size += chunk.byteLength
    if (size > maxBytes) return undefined
    read += decoder.decode(chunk, { stream: true })
  }
  return read
}
