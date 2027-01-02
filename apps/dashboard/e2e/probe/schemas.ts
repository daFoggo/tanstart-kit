import { z } from "zod/mini"

const DRAFT_MAX = 50

export const draftSchema = z.string().check(z.trim(), z.maxLength(DRAFT_MAX))

export const probeSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.nullable(z.string()),
})

const itemsSortSchema = z.enum(["name", "-name"])

export const itemsSearchSchema = z.object({
  q: z._default(
    z.catch(z.coerce.string<string>().check(z.trim(), z.maxLength(100)), ""),
    ""
  ),
  sort: z._default(z.catch(itemsSortSchema, "name"), "name"),
  page: z._default(z.catch(z.int().check(z.positive()), 1), 1),
})

// why: a page with ten rows does not fit a window of 1280 x 720, which e2e/layout.spec.ts of web asks, https://playwright.dev/docs/emulation#viewport
const ITEMS_PER_PAGE = 3

export const lastItemsPage = (total: number) =>
  Math.max(Math.ceil(total / ITEMS_PER_PAGE), 1)

export const itemsPageSize = String(ITEMS_PER_PAGE)

export const itemsSearchDefaults = itemsSearchSchema.parse({})

export type ItemsSearch = z.output<typeof itemsSearchSchema>

export const itemSchema = z.object({ id: z.string(), name: z.string() })

export const itemsSchema = z.object({
  items: z.array(itemSchema),
  total: z.int(),
})

export const newItemSchema = z.object({
  name: z.string().check(z.trim(), z.minLength(1), z.maxLength(100)),
})

export type NewItem = z.output<typeof newItemSchema>
