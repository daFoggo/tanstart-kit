import { Button } from "@workspace/ui/components/button"
import {
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  ResponsiveDrawer,
} from "@workspace/ui/components/drawer"
import { Input } from "@workspace/ui/components/input"
import { useIsMobile } from "@workspace/ui/hooks/use-mobile"
import { useState } from "react"

function OpenDrawer({ onClosed }: { onClosed: () => void }) {
  const [open, setOpen] = useState(true)
  const isMobile = useIsMobile()
  const [firstAnswer] = useState(isMobile)
  return (
    <ResponsiveDrawer
      open={open}
      onOpenChange={setOpen}
      onOpenChangeComplete={(isOpen) => {
        if (!isOpen) onClosed()
      }}
    >
      <DrawerContent>
        <DrawerHeader>
          <DrawerTitle>Mounted open</DrawerTitle>
        </DrawerHeader>
        <DrawerBody>
          <Input aria-label="First field" />
          <output>{firstAnswer ? "Phone" : "Wide"}</output>
        </DrawerBody>
      </DrawerContent>
    </ResponsiveDrawer>
  )
}

export function MountedDrawer() {
  const [isShown, setIsShown] = useState(false)
  return (
    <>
      <Button
        onClick={() => {
          setIsShown(true)
        }}
      >
        Mount an open drawer
      </Button>
      {isShown && (
        <OpenDrawer
          onClosed={() => {
            setIsShown(false)
          }}
        />
      )}
    </>
  )
}
