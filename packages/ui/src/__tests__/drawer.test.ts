import type { ComponentProps } from "react"

import { expectTypeOf, test } from "vite-plus/test"

import type { ResponsiveDrawer } from "../components/drawer"

type Props = ComponentProps<typeof ResponsiveDrawer>
type State = Pick<Props, "open" | "onOpenChange">

test("the app always holds the state of a drawer with a form", () => {
  expectTypeOf<Extract<keyof Props, "defaultOpen">>().toBeNever()
  expectTypeOf<State>().toEqualTypeOf<Required<State>>()
})
