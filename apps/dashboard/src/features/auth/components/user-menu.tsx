import { IconLogout, IconSelector, IconWorld } from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@workspace/ui/components/sidebar"
import { cn } from "@workspace/ui/lib/utils"

import { FormError } from "@/components/form-error"
import { initial } from "@/lib/initial"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"
import { currentUserQuery, signOutMutation } from "../queries"

function Person({
  name,
  email,
  overflow = "truncate",
}: {
  name: string
  email: string | null
  overflow?: "truncate" | "wrap-anywhere"
}) {
  return (
    <span className="grid min-w-0 flex-1 text-left text-sm leading-tight">
      <span className={cn("font-medium", overflow)}>{name}</span>
      {email && <span className={cn("text-xs", overflow)}>{email}</span>}
    </span>
  )
}

export function UserMenu() {
  const { data: user } = useSuspenseQuery(currentUserQuery)
  const signOut = useMutation(signOutMutation)
  const hydrated = useHydrated()

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                aria-label={m.user_menu({ name: user.name })}
                disabled={!hydrated}
              />
            }
          >
            <Avatar>
              <AvatarFallback>{initial(user.name)}</AvatarFallback>
            </Avatar>
            <Person name={user.name} email={user.email} />
            <IconSelector aria-hidden="true" className="ml-auto" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" className="md:min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuLabel className="text-sm font-normal text-foreground">
                <Person
                  name={user.name}
                  email={user.email}
                  overflow="wrap-anywhere"
                />
              </DropdownMenuLabel>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuItem
                render={
                  <a href={localizeHref("/")}>
                    <IconWorld aria-hidden="true" />
                    {m.link_web()}
                  </a>
                }
              />
              {signOut.isError && (
                <div className="p-1">
                  <FormError
                    error={signOut.error}
                    fallback={m.logout_failed()}
                    unanswered={m.logout_failed()}
                  />
                </div>
              )}
              <DropdownMenuItem
                closeOnClick={false}
                disabled={signOut.isPending || signOut.isSuccess}
                onClick={() => {
                  signOut.mutate()
                }}
              >
                <IconLogout aria-hidden="true" />
                {m.logout()}
              </DropdownMenuItem>
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
