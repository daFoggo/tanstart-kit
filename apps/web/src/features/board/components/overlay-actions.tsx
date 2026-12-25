import { IconInfoCircle } from "@tabler/icons-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@workspace/ui/components/alert-dialog"
import { Avatar, AvatarFallback } from "@workspace/ui/components/avatar"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@workspace/ui/components/dialog"
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "@workspace/ui/components/drawer"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@workspace/ui/components/hover-card"
import { Input } from "@workspace/ui/components/input"
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@workspace/ui/components/popover"
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@workspace/ui/components/sheet"
import { toast } from "@workspace/ui/components/toast"
import { useState } from "react"

import { m } from "@/paraglide/messages"
import { initials } from "../people"

const owner = "Mai Trần"

export function OverlayActions() {
  const [name, setName] = useState("Atlas")
  const [renaming, setRenaming] = useState(false)
  const [deleting, setDeleting] = useState(false)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="wrap-anywhere">{name}</h2>
        </CardTitle>
        <CardDescription className="flex flex-wrap gap-1">
          <span>{m.board_project_owner()}</span>
          <HoverCard>
            <HoverCardTrigger href="mailto:mai@example.com">
              <span className="font-medium text-foreground underline underline-offset-4">
                {owner}
              </span>
            </HoverCardTrigger>
            <HoverCardContent className="flex items-center gap-3">
              <Avatar>
                <AvatarFallback>{initials(owner)}</AvatarFallback>
              </Avatar>
              <p>{m.board_project_owner_text()}</p>
            </HoverCardContent>
          </HoverCard>
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-3">
        <Dialog open={renaming} onOpenChange={setRenaming}>
          <DialogTrigger render={<Button variant="outline" />}>
            {m.board_project_rename()}
          </DialogTrigger>
          <DialogContent showCloseButton={false}>
            <form
              className="contents"
              onSubmit={(event) => {
                event.preventDefault()
                const next = new FormData(event.currentTarget).get("project")
                if (typeof next === "string") setName(next.trim())
                setRenaming(false)
              }}
            >
              <DialogHeader>
                <DialogTitle>{m.board_project_rename()}</DialogTitle>
                <DialogDescription>
                  {m.board_project_rename_text()}
                </DialogDescription>
              </DialogHeader>
              <Field>
                <FieldLabel htmlFor="board-project">
                  {m.board_project_name()}
                </FieldLabel>
                <Input
                  id="board-project"
                  name="project"
                  autoComplete="off"
                  required
                  // why: spaces alone are not a name
                  pattern=".*\S.*"
                  title={m.board_project_name_hint()}
                  defaultValue={name}
                />
              </Field>
              <DialogFooter>
                <DialogClose render={<Button variant="outline" />}>
                  {m.board_cancel()}
                </DialogClose>
                <Button type="submit">{m.board_save()}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
        <Sheet>
          <SheetTrigger render={<Button variant="outline" />}>
            {m.board_project_activity()}
          </SheetTrigger>
          <SheetContent showCloseButton={false}>
            <SheetHeader>
              <SheetTitle>{m.board_project_activity()}</SheetTitle>
              <SheetDescription>
                {m.board_project_activity_text()}
              </SheetDescription>
            </SheetHeader>
            <SheetFooter>
              <SheetClose render={<Button variant="outline" />}>
                {m.board_close()}
              </SheetClose>
            </SheetFooter>
          </SheetContent>
        </Sheet>
        <Drawer>
          <DrawerTrigger render={<Button variant="outline" />}>
            {m.board_project_share()}
          </DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>{m.board_project_share()}</DrawerTitle>
              <DrawerDescription>
                {m.board_project_share_text()}
              </DrawerDescription>
            </DrawerHeader>
            <DrawerFooter>
              <DrawerClose render={<Button variant="outline" />}>
                {m.board_close()}
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
        <Popover>
          <PopoverTrigger
            render={
              <Button
                variant="ghost"
                size="icon"
                aria-label={m.board_project_about()}
              />
            }
          >
            <IconInfoCircle />
          </PopoverTrigger>
          <PopoverContent>
            <PopoverHeader>
              <PopoverTitle>{m.board_project_about()}</PopoverTitle>
              <PopoverDescription>
                {m.board_project_about_text()}
              </PopoverDescription>
            </PopoverHeader>
          </PopoverContent>
        </Popover>
      </CardContent>
      <CardFooter>
        <AlertDialog open={deleting} onOpenChange={setDeleting}>
          <AlertDialogTrigger render={<Button variant="destructive" />}>
            {m.board_project_delete()}
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {m.board_project_delete_title({ name })}
              </AlertDialogTitle>
              <AlertDialogDescription>
                {m.board_project_delete_text()}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{m.board_cancel()}</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                onClick={() => {
                  setDeleting(false)
                  toast.add({ title: m.board_project_deleted() })
                }}
              >
                {m.board_project_delete()}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </CardFooter>
    </Card>
  )
}
