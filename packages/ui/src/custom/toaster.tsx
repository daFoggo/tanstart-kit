import { IconCircleCheck } from "@tabler/icons-react"

import {
  Toast,
  ToastAction,
  ToastClose,
  ToastContent,
  ToastDescription,
  ToastPortal,
  ToastProvider,
  ToastTitle,
  ToastViewport,
  toast,
  useToastManager,
} from "@workspace/ui/components/toast"

function Toasts({ closeLabel }: { closeLabel: string }) {
  const { toasts } = useToastManager()

  return toasts.map((item) => (
    <Toast key={item.id} toast={item}>
      <ToastContent>
        {item.type === "success" && (
          <IconCircleCheck aria-hidden="true" className="size-4 shrink-0" />
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <ToastTitle />
          <ToastDescription />
        </div>
        <ToastAction />
        <ToastClose aria-label={closeLabel} />
      </ToastContent>
    </Toast>
  ))
}

function Toaster({ label, closeLabel }: { label: string; closeLabel: string }) {
  return (
    <ToastProvider toastManager={toast}>
      <ToastPortal>
        <ToastViewport aria-label={label}>
          <Toasts closeLabel={closeLabel} />
        </ToastViewport>
      </ToastPortal>
    </ToastProvider>
  )
}

export { Toaster }
