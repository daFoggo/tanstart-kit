import { createFileRoute } from "@tanstack/react-router"

import { SignInExample } from "@/features/auth/components/sign-in-example"
import { ExamplePage } from "@/features/examples/components/example-page"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/sign-in")({
  head: () => ({ meta: [{ title: m.login_title() }] }),
  component: SignIn,
})

function SignIn() {
  return (
    <ExamplePage name="sign-in">
      <SignInExample />
    </ExamplePage>
  )
}
