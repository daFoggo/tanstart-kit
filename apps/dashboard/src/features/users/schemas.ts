import { z } from "zod/mini"

export const usersSearchSchema = z.object({
  page: z._default(z.catch(z.int().check(z.positive()), 1), 1),
})

export const usersSearchDefaults = usersSearchSchema.parse({})

export type UsersSearch = z.output<typeof usersSearchSchema>

export const usersSchema = z.object({
  items: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      email: z.nullable(z.string()),
      roles: z.array(z.string()),
    })
  ),
  total: z.int(),
})
