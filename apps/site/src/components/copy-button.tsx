import { IconCheck, IconCopy, IconX } from "@tabler/icons-react"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { useState } from "react"

import { m } from "@/paraglide/messages"

const states = {
  ready: { Icon: IconCopy, text: () => "" },
  copied: { Icon: IconCheck, text: () => m.copy_done() },
  failed: { Icon: IconX, text: () => m.copy_failed() },
}

export function CopyButton({ value }: { value: string }) {
  const hydrated = useHydrated()
  const [state, setState] = useState<keyof typeof states>("ready")
  const { Icon, text } = states[state]
  const reset = () => {
    setState("ready")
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
    <>
      <Button
        variant="ghost"
        size="icon-xs"
        aria-label={m.copy_label()}
        title={text()}
        disabled={!hydrated}
        onClick={() => void copy()}
        onBlur={reset}
        onMouseLeave={reset}
      >
        <Icon aria-hidden="true" />
      </Button>
      <output className="sr-only">{text()}</output>
    </>
  )
}
