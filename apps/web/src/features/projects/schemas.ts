import { z } from "zod/mini"

export const PAGE_SIZE = 10

export const projectsSortSchema = z.enum(["name", "-name", "owner", "-owner"])

export const projectsSearchDefaults = { q: "", sort: "name", page: 1 } as const

export const projectsSearchSchema = z.object({
  // why: the router reads ?q=35 as a number
  q: z._default(
    z.catch(z.coerce.string<string>().check(z.trim(), z.maxLength(100)), ""),
    ""
  ),
  sort: z._default(z.catch(projectsSortSchema, "name"), "name"),
  page: z._default(z.catch(z.int().check(z.positive()), 1), 1),
})

export type ProjectsSearch = z.output<typeof projectsSearchSchema>

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  owner: z.string(),
})

export type Project = z.output<typeof projectSchema>

export const newProjectSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(100)),
})

export type NewProject = z.output<typeof newProjectSchema>

export const projectsSchema = z.object({
  items: z.array(projectSchema),
  total: z.int(),
})
