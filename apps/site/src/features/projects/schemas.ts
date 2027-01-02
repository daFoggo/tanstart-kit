import { z } from "zod/mini"

export const projectsSortSchema = z.enum([
  "name",
  "-name",
  "owner",
  "-owner",
  "created",
  "-created",
])

export const projectsSearchSchema = z.object({
  q: z._default(
    z.catch(z.coerce.string<string>().check(z.trim(), z.maxLength(100)), ""),
    ""
  ),
  sort: z._default(z.catch(projectsSortSchema, "-created"), "-created"),
  page: z._default(z.catch(z.int().check(z.positive()), 1), 1),
})

export const projectsSearchDefaults = projectsSearchSchema.parse({})

export type ProjectsSearch = z.output<typeof projectsSearchSchema>

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  owner: z.string(),
  created_at: z.iso.datetime({ offset: true }),
})

export type Project = z.output<typeof projectSchema>

const PROJECT_NAME_MAX = 60

export const newProjectSchema = z.object({
  name: z
    .string()
    .check(z.trim(), z.minLength(1), z.maxLength(PROJECT_NAME_MAX)),
})

export type NewProject = z.output<typeof newProjectSchema>

export const projectsSchema = z.object({
  items: z.array(projectSchema),
  total: z.int(),
})
