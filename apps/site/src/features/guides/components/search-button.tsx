import { IconSearch } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { isFileMissing } from "@workspace/core/errors/missing-file"
import { Button } from "@workspace/ui/components/button"
import { Kbd } from "@workspace/ui/components/kbd"
import { Spinner } from "@workspace/ui/components/spinner"
import { FailureAlert } from "@workspace/ui/custom/failure-alert"
import { useCallback, useState } from "react"

import { m } from "@/paraglide/messages"

const load = async () => {
  const [{ SearchDialog }, { parts }] = await Promise.all([
    import("./search-dialog"),
    import("virtual:guide-parts"),
  ])
  return { SearchDialog, parts }
}

export function SearchButton() {
  const hydrated = useHydrated()
  const [isOpen, setOpen] = useState(false)
  const [state, setState] = useState<"ready" | "loading" | "failed">("ready")
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof load>>>()
  const listen = useCallback((button: HTMLButtonElement | null) => {
    const press = (event: KeyboardEvent) => {
      const isShortcut =
        (event.ctrlKey || event.metaKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === "k"
      if (!isShortcut) return
      event.preventDefault()
      button?.click()
    }
    document.addEventListener("keydown", press)
    return () => {
      document.removeEventListener("keydown", press)
    }
  }, [])
  const open = async () => {
    if (state === "loading") return
    if (!loaded) {
      const { href } = location
      setState("loading")
      try {
        setLoaded(await load())
      } catch (error) {
        setState("failed")
        const isHere = location.href === href
        if (state === "failed" && isHere && isFileMissing(error)) {
          location.reload()
        }
        return
      }
      setState("ready")
      if (location.href !== href) return
    }
    setOpen(true)
  }

  return (
    <>
      {state === "failed" && (
        <div className="absolute end-4 top-full rounded-b-lg border border-t-0 bg-background p-4">
          <FailureAlert>{m.search_failed()}</FailureAlert>
        </div>
      )}
      <Button
        ref={listen}
        variant="outline"
        disabled={!hydrated}
        aria-label={m.search_label()}
        aria-keyshortcuts="Control+K Meta+K"
        aria-haspopup="dialog"
        aria-busy={state === "loading"}
        onClick={() => void open()}
        className="text-muted-foreground lg:w-64 lg:justify-start"
      >
        {state === "loading" ? (
          <Spinner aria-hidden="true" />
        ) : (
          <IconSearch aria-hidden="true" />
        )}
        <span className="hidden lg:inline">{m.search_label()}</span>
        <Kbd className="ms-auto hidden lg:inline-flex">
          {hydrated && navigator.userAgent.includes("Mac") ? "⌘ K" : "Ctrl K"}
        </Kbd>
      </Button>
      {loaded && (
        <loaded.SearchDialog
          parts={loaded.parts}
          open={isOpen}
          onOpenChange={setOpen}
        />
      )}
    </>
  )
}
