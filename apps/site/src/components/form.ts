import { createAppForm } from "@workspace/core/form/create-app-form"

import { m } from "@/paraglide/messages"

export const { useAppForm, fieldErrors } = createAppForm({
  required: m.form_required,
  tooLong: m.form_too_long,
  email: m.form_email,
  invalid: m.form_invalid,
})
