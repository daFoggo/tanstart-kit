import { IconDots, IconMail } from "@tabler/icons-react"
import {
  Avatar,
  AvatarBadge,
  AvatarFallback,
} from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemMedia,
  ItemTitle,
} from "@workspace/ui/components/item"
import { toast } from "@workspace/ui/components/toast"
import { useRef, useState } from "react"

import { m } from "@/paraglide/messages"
import { initials, people } from "../people"

const roles = {
  owner: m.board_team_owner,
  editor: m.board_team_editor,
  viewer: m.board_team_viewer,
}

export function TeamAccess() {
  const [members, setMembers] = useState(people)
  const title = useRef<HTMLHeadingElement>(null)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 ref={title} tabIndex={-1}>
            {m.board_team_title()}
          </h2>
        </CardTitle>
        <CardDescription>{m.board_team_text()}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const email = new FormData(event.currentTarget).get("email")
            if (typeof email !== "string") return
            toast.add({
              type: "success",
              title: m.board_team_invited({ email }),
            })
            event.currentTarget.reset()
          }}
        >
          <InputGroup>
            <InputGroupAddon>
              <IconMail />
            </InputGroupAddon>
            <InputGroupInput
              name="email"
              type="email"
              required
              autoComplete="off"
              aria-label={m.board_team_email()}
              placeholder={m.board_team_email_example()}
            />
            <InputGroupAddon align="inline-end">
              <InputGroupButton type="submit" variant="default">
                {m.board_team_invite()}
              </InputGroupButton>
            </InputGroupAddon>
          </InputGroup>
        </form>
        <ItemGroup>
          {members.map((person, index) => (
            <Item key={person.email} size="xs">
              <ItemMedia>
                <Avatar>
                  <AvatarFallback>{initials(person.name)}</AvatarFallback>
                  {person.online && (
                    <AvatarBadge>
                      <span className="sr-only">{m.board_team_online()}</span>
                    </AvatarBadge>
                  )}
                </Avatar>
              </ItemMedia>
              <ItemContent>
                <ItemTitle>{person.name}</ItemTitle>
                <ItemDescription>{roles[person.role]()}</ItemDescription>
              </ItemContent>
              <ItemActions>
                <DropdownMenu>
                  <DropdownMenuTrigger
                    render={
                      <Button
                        variant="ghost"
                        size="icon"
                        aria-label={m.board_team_manage({ name: person.name })}
                      />
                    }
                  >
                    <IconDots />
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-44">
                    <DropdownMenuRadioGroup
                      value={person.role}
                      onValueChange={(role: typeof person.role) => {
                        setMembers((all) =>
                          all.map((one) =>
                            one.email === person.email ? { ...one, role } : one
                          )
                        )
                      }}
                    >
                      <DropdownMenuLabel>
                        {m.board_team_role()}
                      </DropdownMenuLabel>
                      <DropdownMenuRadioItem value="owner">
                        {roles.owner()}
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="editor">
                        {roles.editor()}
                      </DropdownMenuRadioItem>
                      <DropdownMenuRadioItem value="viewer">
                        {roles.viewer()}
                      </DropdownMenuRadioItem>
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuGroup>
                      <DropdownMenuItem
                        variant="destructive"
                        onClick={() => {
                          setMembers((all) =>
                            all.filter((one) => one.email !== person.email)
                          )
                          title.current?.focus()
                          toast.add({
                            title: m.board_team_removed({ name: person.name }),
                            actionProps: {
                              children: m.board_undo(),
                              onClick: () => {
                                setMembers((all) =>
                                  all.some((one) => one.email === person.email)
                                    ? all
                                    : all.toSpliced(index, 0, person)
                                )
                              },
                            },
                          })
                        }}
                      >
                        {m.board_team_remove()}
                      </DropdownMenuItem>
                    </DropdownMenuGroup>
                  </DropdownMenuContent>
                </DropdownMenu>
              </ItemActions>
            </Item>
          ))}
        </ItemGroup>
      </CardContent>
    </Card>
  )
}
