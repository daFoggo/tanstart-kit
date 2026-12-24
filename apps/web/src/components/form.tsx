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
        onBlur={field.handleBlur}
        onChange={(event) => {
          field.handleChange(event.target.value)
        }}
      />
      <FieldError id={id + "-error"} errors={errors} />
    </Field>
  )
}

function Form(props: Omit<ComponentProps<"form">, "onSubmit" | "method">) {
  const form = useFormContext()

  return (
    <form
      {...props}
      // why: a submit before hydration must not put the values in the URL
      method="post"
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        const element = event.currentTarget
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
