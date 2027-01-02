import { IconCheck, IconCopy } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

export function CopyButton({ value }: { value: string }) {
  const hydrated = useHydrated()
  const [state, setState] = useState<"ready" | "copied" | "failed">("ready")
  const isCopied = state === "copied"
  const reset = () => {
    if (isCopied) setState("ready")
  }
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value)
      setState("copied")
    } catch {
      setState("failed")
    }
  }

  return (
    <div lang={getLocale()} className="flex items-center gap-2">
      <output
        className={
          state === "failed"
            ? "rounded-md bg-background px-2 py-1 text-xs text-destructive"
            : "sr-only"
        }
      >
        {state === "failed" && m.copy_failed()}
        {isCopied && m.copy_done()}
      </output>
      <Button
        variant="outline"
        size="icon-xs"
        aria-label={m.copy_label()}
        disabled={!hydrated}
        onClick={() => void copy()}
        onBlur={reset}
        onMouseLeave={reset}
      >
        {isCopied ? (
          <IconCheck aria-hidden="true" />
        ) : (
          <IconCopy aria-hidden="true" />
        )}
      </Button>
    </div>
  )
}
