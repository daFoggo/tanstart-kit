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

import { FormError } from "@/components/form-error"
import { initial } from "@/lib/initial"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"
import { currentUserQuery, signOutMutation } from "../queries"

function Person({ name, email }: { name: string; email: string | null }) {
  return (
    <span className="grid flex-1 text-left text-sm leading-tight">
      <span className="truncate font-medium">{name}</span>
      {email && <span className="truncate text-xs">{email}</span>}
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
                <Person name={user.name} email={user.email} />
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
