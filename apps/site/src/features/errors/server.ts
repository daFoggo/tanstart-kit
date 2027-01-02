import { api } from "@workspace/core/request/api"
import { z } from "zod/mini"

import type { Fault, Note } from "./schemas"

const nothing = z.object({})

export const readFault = (session: { accessToken: string }, fault: Fault) =>
  api(session, `/faults/${fault}`, nothing)

export const writeNote = (session: { accessToken: string }, note: Note) =>
  api(session, "/notes", nothing, { method: "POST", json: note })
