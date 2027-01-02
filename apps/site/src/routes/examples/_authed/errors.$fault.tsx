import { createFileRoute, notFound } from "@tanstack/react-router"

import { FaultOver } from "@/features/errors/components/fault-over"
import { faultQuery } from "@/features/errors/queries"
import { faultSchema } from "@/features/errors/schemas"
import { m } from "@/paraglide/messages"

export const Route = createFileRoute("/examples/_authed/errors/$fault")({
  loader: async ({ context, params }) => {
    const fault = faultSchema.safeParse(params.fault)
    if (!fault.success) throw notFound()
    await context.queryClient.query(faultQuery(fault.data))
  },
  head: () => ({ meta: [{ title: m.examples_errors_title() }] }),
  component: FaultOver,
})
