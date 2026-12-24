import { IconHome, IconInbox, IconUsers } from "@tabler/icons-react"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@workspace/ui/components/breadcrumb"
import { Button } from "@workspace/ui/components/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemTitle,
} from "@workspace/ui/components/item"
import {
  Menubar,
  MenubarContent,
  MenubarGroup,
  MenubarItem,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarTrigger,
} from "@workspace/ui/components/menubar"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@workspace/ui/components/resizable"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from "@workspace/ui/components/sidebar"
import { toast } from "@workspace/ui/components/toast"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@workspace/ui/components/tooltip"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { people } from "../people"

const project = "Atlas"

const sections = [
  { id: "home", label: m.board_shell_home, icon: IconHome },
  { id: "inbox", label: m.board_shell_inbox, icon: IconInbox, count: 4 },
  { id: "people", label: m.board_shell_people, icon: IconUsers },
]

export function WorkspaceShell() {
  const [section, setSection] = useState("inbox")
  const [open, setOpen] = useState(people[0]?.email)
  const reader = people.find(({ email }) => email === open)

  return (
    <section
      aria-label={m.board_shell_title()}
      className="h-96 overflow-hidden rounded-xl border"
    >
      <TooltipProvider>
        <SidebarProvider className="h-full min-h-0">
          <Sidebar collapsible="none" className="hidden w-52 md:flex">
            <SidebarContent>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {sections.map(({ id, label, icon: Icon, count }) => (
                      <SidebarMenuItem key={id}>
                        <SidebarMenuButton
                          isActive={section === id}
                          aria-current={section === id ? "true" : undefined}
                          onClick={() => {
                            setSection(id)
                          }}
                        >
                          <Icon />
                          <span>{label()}</span>
                        </SidebarMenuButton>
                        {count && <SidebarMenuBadge>{count}</SidebarMenuBadge>}
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>
          </Sidebar>
          <div className="flex min-w-0 flex-1 flex-col md:border-l">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b p-2">
              <Breadcrumb aria-label={m.board_shell_path()} className="ml-2">
                <BreadcrumbList>
                  <BreadcrumbItem>{project}</BreadcrumbItem>
                  <BreadcrumbSeparator />
                  <BreadcrumbItem>
                    <BreadcrumbPage>
                      {sections.find(({ id }) => id === section)?.label()}
                    </BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
              <Menubar>
                <MenubarMenu>
                  <MenubarTrigger className="md:hidden">
                    {m.board_shell_sections()}
                  </MenubarTrigger>
                  <MenubarContent>
                    <MenubarRadioGroup
                      value={section}
                      onValueChange={setSection}
                    >
                      {sections.map(({ id, label }) => (
                        <MenubarRadioItem key={id} value={id}>
                          {label()}
                        </MenubarRadioItem>
                      ))}
                    </MenubarRadioGroup>
                  </MenubarContent>
                </MenubarMenu>
                <MenubarMenu>
                  <MenubarTrigger>{m.board_shell_message()}</MenubarTrigger>
                  <MenubarContent align="end">
                    <MenubarGroup>
                      <MenubarItem
                        onClick={() => {
                          toast.add({ title: m.board_shell_archived() })
                        }}
                      >
                        {m.board_shell_archive()}
                      </MenubarItem>
                    </MenubarGroup>
                  </MenubarContent>
                </MenubarMenu>
              </Menubar>
            </div>
            {section === "inbox" ? (
              <ResizablePanelGroup className="min-h-0 flex-1">
                <ResizablePanel defaultSize="40%" minSize="30%">
                  <ScrollArea className="h-full">
                    <div className="p-2">
                      <ItemGroup>
                        {people.map(({ name, email }) => (
                          <Item
                            key={email}
                            size="xs"
                            variant={open === email ? "muted" : "default"}
                            render={
                              <button
                                type="button"
                                aria-label={name}
                                className="text-left"
                                aria-pressed={open === email}
                                onClick={() => {
                                  setOpen(email)
                                }}
                              />
                            }
                          >
                            <ItemContent className="min-w-0">
                              <ItemTitle>{name}</ItemTitle>
                              <ItemDescription>
                                {m.board_shell_subject()}
                              </ItemDescription>
                            </ItemContent>
                          </Item>
                        ))}
                      </ItemGroup>
                    </div>
                  </ScrollArea>
                </ResizablePanel>
                <ResizableHandle
                  withHandle
                  aria-label={m.board_shell_resize()}
                />
                <ResizablePanel minSize="30%">
                  <ScrollArea className="h-full">
                    <article className="flex flex-col items-start gap-3 p-4 text-sm">
                      <h2 className="text-base font-semibold">
                        {m.board_shell_subject()}
                      </h2>
                      <p className="text-muted-foreground">{reader?.name}</p>
                      <p className="max-w-prose text-pretty">
                        {m.board_shell_body()}
                      </p>
                      <Tooltip>
                        <TooltipTrigger
                          render={
                            <Button
                              variant="outline"
                              onClick={() => {
                                toast.add({ title: m.board_shell_replied() })
                              }}
                            />
                          }
                        >
                          {m.board_shell_reply()}
                        </TooltipTrigger>
                        <TooltipContent>
                          {m.board_shell_reply_hint()}
                        </TooltipContent>
                      </Tooltip>
                    </article>
                  </ScrollArea>
                </ResizablePanel>
              </ResizablePanelGroup>
            ) : (
              <Empty>
                <EmptyHeader>
                  <EmptyTitle>{m.board_shell_empty()}</EmptyTitle>
                  <EmptyDescription>
                    {m.board_shell_empty_text()}
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </div>
        </SidebarProvider>
      </TooltipProvider>
    </section>
  )
}
