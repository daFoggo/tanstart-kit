// why: the router does nothing for an address that is open already, https://tanstack.com/router/latest/docs/framework/react/guide/navigation
export function showPart(id = "") {
  const heading = id
    ? document.getElementById(id)
    : document.querySelector("h1")
  heading?.scrollIntoView()
  heading?.focus({ preventScroll: true })
}
