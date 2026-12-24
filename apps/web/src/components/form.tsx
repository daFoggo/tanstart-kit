import type { AnyFormApi } from "@tanstack/react-form"
import {
  createFormHook,
  createFormHookContexts,
  revalidateLogic,
} from "@tanstack/react-form"
import { Field, FieldError, FieldLabel } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import { useId } from "react"
import type { ComponentProps } from "react"
import { z } from "zod/mini"

import { ApiError } from "@/lib/api-error"
import { m } from "@/paraglide/messages"

// why: zod/mini has no messages, this runs per check so it follows the language
z.config({
  customError: (issue) => {
    const isText = "origin" in issue && issue.origin === "string"
    if (issue.code === "too_small" && isText && issue.minimum === 1) {
      return m.form_required()
    }
    if (issue.code === "too_big" && isText) {
      return m.form_too_long({ max: Number(issue.maximum) })
    }
    if (issue.code === "invalid_format" && issue.format === "email") {
      return m.form_email()
    }
    return m.form_invalid()
  },
})

const { fieldContext, formContext, useFieldContext, useFormContext } =
  createFormHookContexts()

function TextField({
  label,
  ...props
}: { label: string } & Omit<ComponentProps<"input">, "id" | "name" | "value">) {
  const field = useFieldContext<string>()
  const id = useId()
  const { errors, isValid } = field.state.meta

  // why: no onBlur, it would remove the message and move the button away from under a click

  return (
    <Field data-invalid={!isValid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        {...props}
        id={id}
        name={field.name}
        // why: the browser keeps text entered before hydration, the form does not know it
        ref={(input) => {
          if (input && input.value !== field.state.value) {
            field.handleChange(input.value)
          }
        }}
        value={field.state.value}
        aria-invalid={!isValid}
        aria-describedby={isValid ? undefined : id + "-error"}
        onChange={(event) => {
          field.handleChange(event.target.value)
        }}
      />
      <FieldError id={id + "-error"} errors={errors} />
    </Field>
  )
}

function Form(props: Omit<ComponentProps<"form">, "onSubmit" | "method">) {
  const form: AnyFormApi = useFormContext()

  return (
    <form
      {...props}
      // why: a submit before hydration must not put the values in the URL
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const element = event.currentTarget
        // why: the last answer of the backend would block sending the same value again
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

export const { useAppForm } = createFormHook({
  fieldContext,
  formContext,
  fieldComponents: { TextField },
  formComponents: { Form },
})

// why: errors appear on the first submit, then follow each change
export const validationLogic = revalidateLogic()

// why: undefined when no field is at fault, so the form can show a general failure
export function fieldErrors<Name extends string>(
  error: unknown,
  texts: Record<Name, Record<string, string>>
) {
  if (!(error instanceof ApiError)) return undefined
  const { status, code = "", fields } = error
  const errors: Partial<Record<Name, { message: string }>> = {}
  for (const name in texts) {
    if (fields.length > 0 && !fields.includes(name)) continue
    const message =
      texts[name][code] ??
      texts[name][status] ??
      (fields.includes(name) ? m.form_invalid() : undefined)
    if (message) errors[name] = { message }
  }
  return Object.keys(errors).length > 0 ? errors : undefined
}
