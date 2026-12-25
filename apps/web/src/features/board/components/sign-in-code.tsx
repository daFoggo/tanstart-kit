import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@workspace/ui/components/field"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@workspace/ui/components/input-otp"
import { toast } from "@workspace/ui/components/toast"
import { useState } from "react"

import { m } from "@/paraglide/messages"

const CODE_LENGTH = 6

export function SignInCode() {
  const [code, setCode] = useState("")
  const [invalid, setInvalid] = useState(false)

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_code_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_code_text()}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            const complete = code.length === CODE_LENGTH
            setInvalid(!complete)
            if (!complete) {
              event.currentTarget.querySelector("input")?.focus()
            } else {
              toast.add({ type: "success", title: m.board_code_done() })
              setCode("")
            }
          }}
        >
          <FieldGroup>
            <Field data-invalid={invalid}>
              <FieldLabel htmlFor="board-code">
                {m.board_code_label()}
              </FieldLabel>
              <InputOTP
                id="board-code"
                maxLength={CODE_LENGTH}
                value={code}
                onChange={setCode}
                aria-invalid={invalid}
                aria-describedby={invalid ? "board-code-error" : undefined}
              >
                <InputOTPGroup>
                  {Array.from({ length: CODE_LENGTH }, (_, slot) => (
                    <InputOTPSlot
                      key={slot}
                      index={slot}
                      aria-invalid={invalid}
                    />
                  ))}
                </InputOTPGroup>
              </InputOTP>
              {invalid && (
                <FieldError id="board-code-error">
                  {m.board_code_error()}
                </FieldError>
              )}
            </Field>
            <Button type="submit">{m.board_code_submit()}</Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
