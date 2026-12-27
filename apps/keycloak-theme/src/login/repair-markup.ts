const BARCODE = "#kc-totp-secret-qr-code"

export function repairMarkup(root: HTMLElement | null) {
  if (!root) return undefined
  function repair() {
    root?.querySelector(BARCODE)?.setAttribute("alt", "")
    const code = root?.querySelector("#kc-code > input")
    const instruction = code?.previousElementSibling?.textContent
    if (instruction) code?.setAttribute("aria-label", instruction)
    for (const control of root?.querySelectorAll("[aria-invalid]") ?? []) {
      const error = control
        .closest(".kcFormGroupClass")
        ?.querySelector("[id^=input-error]")
      if (control.getAttribute("aria-invalid") === "true" && error) {
        control.setAttribute("aria-describedby", error.id)
      } else {
        control.removeAttribute("aria-describedby")
      }
    }
  }
  repair()
  const observer = new MutationObserver(repair)
  observer.observe(root, {
    subtree: true,
    childList: true,
    attributeFilter: ["aria-invalid"],
  })
  return () => {
    observer.disconnect()
  }
}
