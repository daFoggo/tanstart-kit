import { IconBuildingBank, IconCreditCard } from "@tabler/icons-react"
import { Button } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import { Checkbox } from "@workspace/ui/components/checkbox"
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  NativeSelect,
  NativeSelectOption,
} from "@workspace/ui/components/native-select"
import {
  RadioGroup,
  RadioGroupItem,
} from "@workspace/ui/components/radio-group"
import { Textarea } from "@workspace/ui/components/textarea"
import { toast } from "@workspace/ui/components/toast"

import { m } from "@/paraglide/messages"

export function CheckoutForm() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>{m.board_order_title()}</h2>
        </CardTitle>
        <CardDescription>{m.board_order_text()}</CardDescription>
      </CardHeader>
      <CardContent>
        <form
          onSubmit={(event) => {
            event.preventDefault()
            toast.add({ type: "success", title: m.board_order_done() })
          }}
        >
          <FieldGroup>
            <FieldSet>
              <FieldLegend variant="label">
                {m.board_order_method()}
              </FieldLegend>
              <RadioGroup name="method" defaultValue="card">
                <FieldLabel htmlFor="board-pay-card">
                  <Field orientation="horizontal">
                    <IconCreditCard className="size-5 shrink-0" />
                    <FieldContent>
                      <FieldTitle>{m.board_order_card()}</FieldTitle>
                      <FieldDescription>
                        {m.board_order_card_text()}
                      </FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value="card" id="board-pay-card" />
                  </Field>
                </FieldLabel>
                <FieldLabel htmlFor="board-pay-bank">
                  <Field orientation="horizontal">
                    <IconBuildingBank className="size-5 shrink-0" />
                    <FieldContent>
                      <FieldTitle>{m.board_order_bank()}</FieldTitle>
                      <FieldDescription>
                        {m.board_order_bank_text()}
                      </FieldDescription>
                    </FieldContent>
                    <RadioGroupItem value="bank" id="board-pay-bank" />
                  </Field>
                </FieldLabel>
              </RadioGroup>
            </FieldSet>
            <Field>
              <FieldLabel htmlFor="board-name">
                {m.board_order_name()}
              </FieldLabel>
              <Input id="board-name" name="name" autoComplete="name" required />
            </Field>
            <Field>
              <FieldLabel htmlFor="board-country">
                {m.board_order_country()}
              </FieldLabel>
              <NativeSelect
                id="board-country"
                name="country"
                autoComplete="country"
                className="w-full"
              >
                <NativeSelectOption value="VN">
                  {m.board_order_vietnam()}
                </NativeSelectOption>
                <NativeSelectOption value="DE">
                  {m.board_order_germany()}
                </NativeSelectOption>
              </NativeSelect>
            </Field>
            <Field>
              <FieldLabel htmlFor="board-note">
                {m.board_order_note()}
              </FieldLabel>
              <Textarea id="board-note" name="note" />
              <FieldDescription>{m.board_order_note_text()}</FieldDescription>
            </Field>
            <Field orientation="horizontal">
              <Checkbox id="board-receipt" name="receipt" defaultChecked />
              <FieldLabel htmlFor="board-receipt">
                {m.board_order_receipt()}
              </FieldLabel>
            </Field>
            <Button type="submit">{m.board_order_submit()}</Button>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  )
}
