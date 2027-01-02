import {
  IconAdjustments,
  IconFlask,
  IconLock,
  IconSquare,
} from "@tabler/icons-react"
import { linkOptions } from "@tanstack/react-router"

// why: the typed router knows only the pages of src, https://tanstack.com/router/latest/docs/framework/react/guide/type-safety
const PROBE: string = "/probe"
const FORM: string = "/probe-form"
const STATIC: string = "/probe-static"
const ADMIN: string = "/probe-admin"

export const probePages = [
  {
    link: linkOptions({
      to: PROBE,
      activeOptions: { includeSearch: false },
    }),
    title: () => "Probe",
    Icon: IconFlask,
  },
  {
    link: linkOptions({ to: FORM }),
    title: () => "Probe form",
    Icon: IconAdjustments,
  },
  {
    link: linkOptions({ to: STATIC }),
    title: () => "Probe static",
    Icon: IconSquare,
  },
  {
    link: linkOptions({ to: ADMIN }),
    title: () => "Probe admin",
    Icon: IconLock,
    role: "admin",
  },
]
