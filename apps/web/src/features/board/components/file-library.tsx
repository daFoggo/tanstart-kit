import { IconDots, IconLayoutGrid, IconList } from "@tabler/icons-react"
import { Badge } from "@workspace/ui/components/badge"
import { Button } from "@workspace/ui/components/button"
import {
  ButtonGroup,
  ButtonGroupText,
} from "@workspace/ui/components/button-group"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuItem,
  ContextMenuTrigger,
} from "@workspace/ui/components/context-menu"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@workspace/ui/components/dropdown-menu"
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemTitle,
} from "@workspace/ui/components/item"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@workspace/ui/components/tabs"
import { toast } from "@workspace/ui/components/toast"
import { useRef, useState } from "react"

import { m } from "@/paraglide/messages"
import { getLocale } from "@/paraglide/runtime"

const files = [
  { name: "Brand guidelines", owner: "Mai Trần", size: 4.2, shared: true },
  { name: "Q2 forecast", owner: "Jonas Weber", size: 0.8, shared: false },
  {
    name: "Interview notes with the logistics team, second round",
    owner: "Ravi Patel",
    size: 1.1,
    shared: true,
  },
  { name: "Launch checklist", owner: "Mai Trần", size: 0.3, shared: false },
]

const access = (shared: boolean) => (
  <Badge variant={shared ? "secondary" : "outline"}>
    {shared ? m.board_files_shared() : m.board_files_private()}
  </Badge>
)

const copied = () => {
  toast.add({ title: m.board_files_copied() })
}

export function FileLibrary() {
  const title = useRef<HTMLHeadingElement>(null)
  const [selected, setSelected] = useState<string[]>([])
  const size = new Intl.NumberFormat(getLocale(), {
    style: "unit",
    unit: "megabyte",
  })

  return (
    <Tabs
      defaultValue="list"
      render={<section aria-labelledby="board-files" />}
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="board-files"
          ref={title}
          tabIndex={-1}
          className="text-lg font-semibold tracking-tight"
        >
          {m.board_files_title()}
        </h2>
        <div className="flex flex-wrap items-center gap-3">
          <p aria-live="polite" className="sr-only">
            {selected.length > 0 &&
              m.board_files_selected({ count: selected.length })}
          </p>
          {selected.length > 0 && (
            <ButtonGroup>
              <ButtonGroupText>
                {m.board_files_selected({ count: selected.length })}
              </ButtonGroupText>
              <Button
                variant="outline"
                onClick={() => {
                  setSelected([])
                  title.current?.focus()
                }}
              >
                {m.board_files_clear()}
              </Button>
            </ButtonGroup>
          )}
          <TabsList aria-label={m.board_files_view()}>
            <TabsTrigger value="list">
              <IconList data-icon="inline-start" />
              {m.board_files_list()}
            </TabsTrigger>
            <TabsTrigger value="grid">
              <IconLayoutGrid data-icon="inline-start" />
              {m.board_files_grid()}
            </TabsTrigger>
          </TabsList>
        </div>
      </div>
      <TabsContent value="list">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-10">
                <Checkbox
                  aria-label={m.board_files_select_all()}
                  checked={selected.length === files.length}
                  indeterminate={
                    selected.length > 0 && selected.length < files.length
                  }
                  onCheckedChange={(checked) => {
                    setSelected(checked ? files.map(({ name }) => name) : [])
                  }}
                />
              </TableHead>
              <TableHead>{m.board_files_name()}</TableHead>
              <TableHead>{m.board_files_owner()}</TableHead>
              <TableHead>{m.board_files_access()}</TableHead>
              <TableHead>
                <div className="text-right">{m.board_files_size()}</div>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {files.map((file) => (
              <TableRow
                key={file.name}
                data-state={
                  selected.includes(file.name) ? "selected" : undefined
                }
              >
                <TableCell>
                  <Checkbox
                    aria-label={m.board_files_select({ name: file.name })}
                    checked={selected.includes(file.name)}
                    onCheckedChange={(checked) => {
                      setSelected((all) =>
                        checked
                          ? [...all, file.name]
                          : all.filter((name) => name !== file.name)
                      )
                    }}
                  />
                </TableCell>
                <TableCell>
                  <span className="font-medium">{file.name}</span>
                </TableCell>
                <TableCell>{file.owner}</TableCell>
                <TableCell>{access(file.shared)}</TableCell>
                <TableCell>
                  <div className="text-right tabular-nums">
                    {size.format(file.size)}
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TabsContent>
      <TabsContent value="grid">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {files.map((file) => (
            <ContextMenu key={file.name}>
              <ContextMenuTrigger render={<Item variant="outline" />}>
                <ItemContent>
                  <ItemTitle>{file.name}</ItemTitle>
                  <ItemDescription>{size.format(file.size)}</ItemDescription>
                  {access(file.shared)}
                </ItemContent>
                <ItemActions>
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant="ghost"
                          size="icon"
                          aria-label={m.board_files_actions({
                            name: file.name,
                          })}
                        />
                      }
                    >
                      <IconDots />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuGroup>
                        <DropdownMenuItem onClick={copied}>
                          {m.board_files_copy()}
                        </DropdownMenuItem>
                      </DropdownMenuGroup>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </ItemActions>
              </ContextMenuTrigger>
              <ContextMenuContent>
                <ContextMenuGroup>
                  <ContextMenuItem onClick={copied}>
                    {m.board_files_copy()}
                  </ContextMenuItem>
                </ContextMenuGroup>
              </ContextMenuContent>
            </ContextMenu>
          ))}
        </div>
      </TabsContent>
    </Tabs>
  )
}
