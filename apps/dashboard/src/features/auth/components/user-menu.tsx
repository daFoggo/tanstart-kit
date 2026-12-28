import { IconLogout, IconSelector, IconWorld } from "@tabler/icons-react"
import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import { useHydrated } from "@tanstack/react-router"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  DropdownMenuUser,
} from "@workspace/ui/components/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarUser,
} from "@workspace/ui/components/sidebar"

import { FormError } from "@/components/form-error"
import { initial } from "@/lib/initial"
import { m } from "@/paraglide/messages"
import { localizeHref } from "@/paraglide/runtime"
import { currentUserQuery, signOutMutation } from "../queries"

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
            <SidebarUser name={user.name} detail={user.email} />
            <IconSelector aria-hidden="true" />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="start" className="md:min-w-56">
            <DropdownMenuGroup>
              <DropdownMenuUser name={user.name} detail={user.email} />
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
              <DropdownMenuLinkItem href={localizeHref("/")}>
                <IconWorld aria-hidden="true" />
                {m.link_web()}
              </DropdownMenuLinkItem>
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
