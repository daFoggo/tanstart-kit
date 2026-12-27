import type { AnyFormApi } from "@tanstack/react-form"
import { useHydrated } from "@tanstack/react-router"
import { Button } from "@workspace/ui/components/button"
import { Form as BaseForm } from "@workspace/ui/components/form"
import { Spinner } from "@workspace/ui/components/spinner"
import type { ComponentProps, MouseEvent, ReactNode } from "react"

import { useFormContext } from "./fields"

export function Form(
  props: Pick<ComponentProps<"form">, "children" | "onSubmitCapture">
) {
  const form: AnyFormApi = useFormContext()

  return (
    <BaseForm
      {...props}
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const element = event.currentTarget
        for (const name of Object.keys(form.state.fieldMeta)) {
          form.setFieldMeta(name, (meta) => ({
            ...meta,
            errorMap: { ...meta.errorMap, onSubmit: undefined },
          }))
        }
        void form
          .handleSubmit()
          .then(() =>
            element.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus()
          )
      }}
    />
  )
}

const keepFocusInField = (event: MouseEvent) => {
  event.preventDefault()
}

export function SubmitButton({
  pending,
  children,
}: {
  pending: boolean
  children: ReactNode
}) {
  const hydrated = useHydrated()

  return (
    <Button
      type="submit"
      disabled={!hydrated || pending}
      focusableWhenDisabled={pending}
      onMouseDown={keepFocusInField}
    >
      {pending && <Spinner aria-hidden="true" data-icon="inline-start" />}
      {children}
    </Button>
  )
}
