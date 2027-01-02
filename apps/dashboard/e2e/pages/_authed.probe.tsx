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
import { ButtonLink } from "@workspace/ui/components/button"
import { Card, CardContent } from "@workspace/ui/components/card"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@workspace/ui/components/empty"
import { Field, FieldGroup } from "@workspace/ui/components/field"
import { SearchForm } from "@workspace/ui/components/form"
import {
  Frame,
  FrameFooter,
  FrameHeader,
  FrameStatus,
  FrameTitle,
} from "@workspace/ui/components/frame"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { Page } from "@workspace/ui/components/page"
import {
  Pagination,
  PaginationContent,
  PaginationItem,
  PaginationNext,
  PaginationPrevious,
} from "@workspace/ui/components/pagination"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { toast } from "@workspace/ui/components/toast"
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
import { validationLogic } from "@workspace/core/form/create-app-form"

const PROBE: string = "/probe"

export const Route = createFileRoute("/_authed/probe")({
  validateSearch: itemsSearchSchema,
  search: { middlewares: [stripSearchParams(itemsSearchDefaults)] },
  loaderDeps: ({ search: { q, sort, page } }) => ({ q, sort, page }),
  loader: async ({ context, deps }) => {
    await context.queryClient.query(probeQuery)
    const { total } = await context.queryClient.query(itemsQuery(deps))
    const last = lastItemsPage(total)
    if (deps.page > last) {
      throw redirect({ to: PROBE, search: { ...deps, page: last } })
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
      <Frame>
        <FrameHeader>
          <FrameTitle>Profile</FrameTitle>
        </FrameHeader>
        <Card>
          <Table aria-label="Profile">
            <TableBody>
              <TableRow>
                <TableHead scope="row">Name</TableHead>
                <TableCell wrap>{profile.name}</TableCell>
              </TableRow>
              <TableRow>
                <TableHead scope="row">Email</TableHead>
                <TableCell wrap>{profile.email}</TableCell>
              </TableRow>
            </TableBody>
          </Table>
        </Card>
      </Frame>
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
    <Frame>
      <SearchForm
        key={search.q}
        onSubmit={(event) => {
          event.preventDefault()
          const input = new FormData(event.currentTarget).get("q")
          const q = typeof input === "string" ? input : ""
          void navigate({
            to: PROBE,
            search: { ...search, q, page: 1 },
          })
        }}
      >
        <Input type="hidden" name="sort" value={search.sort} />
        <InputGroup variant="panel" className="min-w-0 flex-1">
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
              <ButtonLink
                variant="ghost"
                size="icon-xs"
                aria-label="Clear search"
                render={
                  <Link to={PROBE} search={{ ...search, q: "", page: 1 }} />
                }
              >
                <IconX aria-hidden="true" />
              </ButtonLink>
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
      <Card>
        {data.total === 0 && (
          <Empty>
            <EmptyHeader>
              <EmptyTitle>No items found</EmptyTitle>
              <EmptyDescription>Nothing matches “{search.q}”.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <ButtonLink
                variant="outline"
                render={
                  <Link to={PROBE} search={{ ...search, q: "", page: 1 }} />
                }
              >
                Show all items
              </ButtonLink>
            </EmptyContent>
          </Empty>
        )}
        {data.total > 0 && (
          <Table aria-label="Items">
            <TableHeader>
              <TableRow>
                <TableHead aria-sort={desc ? "descending" : "ascending"}>
                  <ButtonLink
                    variant="ghost"
                    className="-mr-2 -ml-2.75"
                    render={
                      <Link
                        to={PROBE}
                        activeOptions={{ exact: true }}
                        search={{
                          ...search,
                          sort: desc ? "name" : "-name",
                          page: 1,
                        }}
                      />
                    }
                  >
                    Name
                    <IconSelector aria-hidden="true" data-icon="inline-end" />
                  </ButtonLink>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.items.map(({ id, name }) => (
                <TableRow key={id}>
                  <TableCell wrap>{name}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
      <FrameFooter>
        <FrameStatus>
          Page {search.page} of {count}, {data.total} items
        </FrameStatus>
        {count > 1 && (
          <Pagination aria-label="Pages" className="-mr-1.75 ml-0 w-auto">
            <PaginationContent>
              <PaginationItem>
                <PaginationPrevious
                  text="Previous"
                  tabIndex={search.page <= 1 ? -1 : undefined}
                  render={
                    <Link
                      to={PROBE}
                      activeOptions={{ exact: true }}
                      search={{ ...search, page: search.page - 1 }}
                      disabled={search.page <= 1}
                    />
                  }
                />
              </PaginationItem>
              <PaginationItem>
                <PaginationNext
                  text="Next"
                  tabIndex={search.page >= count ? -1 : undefined}
                  render={
                    <Link
                      to={PROBE}
                      activeOptions={{ exact: true }}
                      search={{ ...search, page: search.page + 1 }}
                      disabled={search.page >= count}
                    />
                  }
                />
              </PaginationItem>
            </PaginationContent>
          </Pagination>
        )}
      </FrameFooter>
    </Frame>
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
