import * as React from "react"
import { cn } from "cn"

function Frame({
  className,
  size = "default",
  ...props
}: React.ComponentProps<"section"> & { size?: "default" | "lg" }) {
  return (
    <section
      data-slot="frame"
      data-size={size}
      className={cn(
        "group/frame flex min-w-0 flex-col gap-1.5 rounded-2xl bg-frame p-1 ring-1 ring-border",
        className
      )}
      {...props}
    />
  )
}

function FrameHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="frame-header"
      className={cn(
        "flex min-h-10 flex-wrap items-center justify-between gap-2 px-4 py-1",
        className
      )}
      {...props}
    />
  )
}

function FrameTitle({
  className,
  children,
  ...props
}: React.ComponentProps<"h2">) {
  return (
    <h2
      data-slot="frame-title"
      className={cn(
        "min-w-0 text-sm font-medium wrap-anywhere outline-none",
        className
      )}
      {...props}
    >
      {children}
    </h2>
  )
}

function FrameFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="frame-footer"
      className={cn(
        "flex min-h-12 flex-wrap items-center justify-between gap-2 px-4 py-2 group-data-[size=lg]/frame:px-2 group-data-[size=lg]/frame:py-3 min-[20rem]:group-data-[size=lg]/frame:px-6 sm:group-data-[size=lg]/frame:px-10",
        className
      )}
      {...props}
    />
  )
}

function FrameStatus({ className, ...props }: React.ComponentProps<"output">) {
  return (
    <output
      data-slot="frame-status"
      className={cn("text-sm text-muted-foreground tabular-nums", className)}
      {...props}
    />
  )
}

export { Frame, FrameFooter, FrameHeader, FrameStatus, FrameTitle }
