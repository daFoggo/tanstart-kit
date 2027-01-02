import { IconSearch } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Kbd } from "@workspace/ui/components/kbd"
import { Spinner } from "@workspace/ui/components/spinner"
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
      if (!(event.ctrlKey || event.metaKey) || event.key !== "k") return
      event.preventDefault()
      button?.click()
    }
    document.addEventListener("keydown", press)
    return () => {
      document.removeEventListener("keydown", press)
    }
  }, [])
  const open = async () => {
    if (!loaded) {
      setState("loading")
      try {
        setLoaded(await load())
      } catch {
        setState("failed")
        return
      }
      setState("ready")
    }
    setOpen(true)
  }

  return (
    <>
      {state === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {m.search_failed()}
        </p>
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
