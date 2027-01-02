import { IconRestore, IconSelector, IconUserCircle } from "@tabler/icons-react"
import { useMutation, useQueryClient } from "@tanstack/react-query"
import { useHydrated, useLocation, useRouter } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import { toast } from "@workspace/ui/components/toast"
import { useState } from "react"

import { FormError } from "@/components/form-error"
import { samplePeople } from "@/lib/sample-people"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"
import { resetSampleMutation } from "../queries"

const loginAs = (as: string, redirect: string) =>
  `${localizeHref("/login")}?${new URLSearchParams({ as, redirect }).toString()}`

export function SampleBar({ user }: { user: { id: string; name: string } }) {
  const here = useLocation({ select: ({ publicHref }) => publicHref })
  const reset = useMutation(resetSampleMutation)
  const queryClient = useQueryClient()
  const router = useRouter()
  const hydrated = useHydrated()
  const [isOpen, setOpen] = useState(false)

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b px-4 py-2 md:px-8">
      <p className="min-w-0 flex-1 basis-64 text-sm text-pretty text-muted-foreground">
        {m.sample_note()}
      </p>
      <DropdownMenu
        open={isOpen}
        onOpenChange={(next) => {
          if (!next && reset.isError) reset.reset()
          setOpen(next)
        }}
      >
        <DropdownMenuTrigger
          render={
            <Button
              variant="outline"
              size="sm"
              aria-label={m.user_menu({ name: user.name })}
              disabled={!hydrated}
            />
          }
        >
          <IconUserCircle aria-hidden="true" data-icon="inline-start" />
          {user.name}
          <IconSelector aria-hidden="true" data-icon="inline-end" />
        </DropdownMenuTrigger>
        <DropdownMenuContent
          align="end"
          className="max-w-(--available-width) min-w-[min(14rem,var(--available-width))]"
        >
          <DropdownMenuGroup>
            <DropdownMenuLabel>{m.sample_label()}</DropdownMenuLabel>
            {Object.entries(samplePeople)
              .filter(([, { id }]) => id !== user.id)
              .map(([as, { name }]) => (
                <DropdownMenuItem
                  key={as}
                  render={
                    <a href={loginAs(as, here)}>
                      <IconUserCircle aria-hidden="true" />
                      {m.sample_switch({ name })}
                    </a>
                  }
                />
              ))}
          </DropdownMenuGroup>
          <DropdownMenuSeparator />
          <DropdownMenuGroup>
            {reset.isError && (
              <div className="p-1">
                <FormError
                  error={reset.error}
                  fallback={m.sample_reset_failed()}
                  unanswered={m.sample_reset_failed()}
                />
              </div>
            )}
            <DropdownMenuItem
              closeOnClick={false}
              disabled={reset.isPending}
              onClick={() => {
                reset.mutate(undefined, {
                  onSuccess: () => {
                    setOpen(false)
                    toast.add({
                      type: "success",
                      title: m.sample_reset_done(),
                    })
                  },
                  onSettled: () => {
                    const failed = queryClient.getQueryCache().findAll({
                      type: "active",
                      predicate: ({ state }) => state.status === "error",
                    })
                    // why: the loaders would show an error page over what the person typed, https://tanstack.com/router/latest/docs/api/router/RouterType#invalidate-method
                    if (failed.length === 0) void router.invalidate()
                  },
                })
              }}
            >
              <IconRestore aria-hidden="true" />
              {m.sample_reset()}
            </DropdownMenuItem>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  )
}
