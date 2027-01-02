import { useMutation, useSuspenseQuery } from "@tanstack/react-query"
import {
  Link,
  createFileRoute,
  redirect,
  stripSearchParams,
  useNavigate,
} from "@tanstack/react-router"
import { IconSearch, IconSelector, IconX } from "@tabler/icons-react"
import { PageHeading } from "@workspace/core/components/page-heading"
import { buttonVariants } from "@workspace/ui/components/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toast } from "@workspace/ui/components/toast"
import { SearchForm } from "@workspace/ui/custom/form"
import { Page } from "@workspace/ui/custom/page"
import { cn } from "@workspace/ui/lib/utils"
import { useRef } from "react"

import { fieldErrors, useAppForm } from "@/components/form"
import { FormError } from "@/components/form-error"
import { createItemMutation, itemsQuery, probeQuery } from "../probe/queries"
import {
  itemsSearchDefaults,
  itemsSearchSchema,
  lastItemsPage,
  newItemSchema,
} from "../probe/schemas"
import type { ItemsSearch, NewItem } from "../probe/schemas"
import { TablePages } from "../probe/table-pages"
import { validationLogic } from "@workspace/core/form/create-app-form"

const PROBE: string = "/probe"
const toSearch = (search: ItemsSearch): object => search

export const Route = createFileRoute("/_authed/probe")({
  validateSearch: itemsSearchSchema,
  search: { middlewares: [stripSearchParams(itemsSearchDefaults)] },
  loaderDeps: ({ search: { q, sort, page } }) => ({ q, sort, page }),
  loader: async ({ context, deps }) => {
    await context.queryClient.query(probeQuery)
    const { total } = await context.queryClient.query(itemsQuery(deps))
    const last = lastItemsPage(total)
    if (deps.page > last) {
      throw redirect({ to: PROBE, search: toSearch({ ...deps, page: last }) })
    }
  },
  head: () => ({ meta: [{ title: "Probe" }] }),
  component: Probe,
})

function Probe() {
  const search = Route.useLoaderDeps()
  const { data: profile } = useSuspenseQuery(probeQuery)

  return (
    <Page data-marker="probe-page">
      <PageHeading title="Probe" />
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Profile</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table aria-label="Profile">
            <TableBody>
              <TableRow>
                <TableHead scope="row">Name</TableHead>
                <TableCell className="wrap-anywhere whitespace-normal">
                  {profile.name}
                </TableCell>
              </TableRow>
              <TableRow>
                <TableHead scope="row">Email</TableHead>
                <TableCell className="wrap-anywhere whitespace-normal">
                  {profile.email}
                </TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <Items search={search} />
      <NewItemForm />
    </Page>
  )
}

function Items({ search }: { search: ItemsSearch }) {
  const { data } = useSuspenseQuery(itemsQuery(search))
  const navigate = useNavigate()
  const count = lastItemsPage(data.total)
  const desc = search.sort.startsWith("-")

  return (
    <>
      <SearchForm
        key={search.q}
        onSubmit={(event) => {
          event.preventDefault()
          const input = new FormData(event.currentTarget).get("q")
          const q = typeof input === "string" ? input : ""
          void navigate({
            to: PROBE,
            search: toSearch({ ...search, q, page: 1 }),
          })
        }}
      >
        <Input type="hidden" name="sort" value={search.sort} />
        <InputGroup className="max-w-sm">
          <InputGroupInput
            type="search"
            id="probe-search"
            name="q"
            maxLength={100}
            defaultValue={search.q}
            aria-label="Search items"
            placeholder="Search items"
          />
          <InputGroupAddon align="inline-end">
            {search.q && (
              <Link
                className={cn(
                  buttonVariants({
                    variant: "ghost",
                    size: "icon-xs",
                  })
                )}
                aria-label="Clear search"
                to={PROBE}
                search={toSearch({ ...search, q: "", page: 1 })}
              >
                <IconX aria-hidden="true" />
              </Link>
            )}
            <InputGroupButton
              type="submit"
              size="icon-xs"
              aria-label="Search items"
            >
              <IconSearch aria-hidden="true" />
            </InputGroupButton>
          </InputGroupAddon>
        </InputGroup>
      </SearchForm>
      <div className="overflow-hidden rounded-lg border">
        {data.total === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No items found</EmptyTitle>
              <EmptyDescription>Nothing matches “{search.q}”.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Link
                className={cn(buttonVariants({ variant: "outline" }))}
                to={PROBE}
                search={toSearch({ ...search, q: "", page: 1 })}
              >
                Show all items
              </Link>
            </EmptyContent>
          </Empty>
        )}
        {data.total > 0 && (
          <Table aria-label="Items">
            <TableHeader>
              <TableRow>
                <TableHead aria-sort={desc ? "descending" : "ascending"}>
                  <Link
                    className={cn(buttonVariants({ variant: "ghost" }))}
                    to={PROBE}
                    activeOptions={{ exact: true }}
                    search={toSearch({
                      ...search,
                      sort: desc ? "name" : "-name",
                      page: 1,
                    })}
                  >
                    Name
                    <IconSelector aria-hidden="true" data-icon="inline-end" />
                  </Link>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map(({ id, name }) => (
                <TableRow key={id}>
                  <TableCell className="wrap-anywhere whitespace-normal">
                    {name}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
      <TablePages
        text={`Page ${search.page} of ${count}, ${data.total} items`}
        page={search.page}
        count={count}
      />
    </>
  )
}

const empty: NewItem = { name: "" }

const rejected = (error: unknown) =>
  fieldErrors<keyof NewItem>(error, {
    name: { name_taken: "An item with this name exists already." },
  })

function NewItemForm() {
  const create = useMutation(createItemMutation)
  const submitted = useRef(empty)
  const form = useAppForm({
    defaultValues: empty,
    validationLogic,
    validators: {
      onDynamic: newItemSchema,
      onSubmitAsync: async ({ formApi }) => {
        try {
          await create.mutateAsync(submitted.current)
        } catch (error) {
          const refused = rejected(error)
          return refused && { fields: refused }
        }
        toast.add({ type: "success", title: "Item created" })
        formApi.reset()
        return undefined
      },
    },
  })

  return (
    <form.AppForm>
      <form.Form
        onSubmitCapture={() => {
          create.reset()
          submitted.current = form.state.values
        }}
      >
        <Card>
          <CardContent>
            <FieldGroup>
              <form.AppField name="name">
                {(field) => <field.TextField label="Name" autoComplete="off" />}
              </form.AppField>
              {create.isError && !rejected(create.error) && (
                <FormError
                  error={create.error}
                  fallback="Could not create the item. Try again."
                />
              )}
              <Field orientation="horizontal">
                <form.SubmitButton pending={create.isPending}>
                  Add
                </form.SubmitButton>
              </Field>
            </FieldGroup>
          </CardContent>
        </Card>
      </form.Form>
    </form.AppForm>
  )
}
