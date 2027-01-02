import { IconSearch, IconX } from "@tabler/icons-react"
import { Link, useLocation, useNavigate } from "@tanstack/react-router"
import { buttonVariants } from "@workspace/ui/components/button"
import { Input } from "@workspace/ui/components/input"
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from "@workspace/ui/components/input-group"
import { SearchForm } from "@workspace/ui/custom/form"
import { cn } from "@workspace/ui/lib/utils"
import { useState } from "react"
import type { ComponentProps } from "react"

import { m } from "@/paraglide/messages"
import { projectsSearchSchema } from "../schemas"
import type { ProjectsSearch } from "../schemas"

const FIELD = "projects-search"

export function ClearSearch({
  search,
  ...props
}: Pick<ComponentProps<"a">, "className" | "children" | "aria-label"> & {
  search: ProjectsSearch
}) {
  return (
    <Link
      {...props}
      to="/examples/projects"
      search={{ ...search, q: "", page: 1 }}
      activeOptions={{ exact: true }}
      onClick={() => {
        document.getElementById(FIELD)?.focus()
      }}
    />
  )
}

export function ProjectSearch({ search }: { search: ProjectsSearch }) {
  const navigate = useNavigate()
  const visit = useLocation({ select: ({ href }) => href })
  const q = useLocation({
    select: (location) => projectsSearchSchema.parse(location.search).q,
  })
  const [draft, setDraft] = useState({ visit, text: q })
  if (draft.visit !== visit) setDraft({ visit, text: q })

  return (
    <SearchForm
      onSubmit={(event) => {
        event.preventDefault()
        void navigate({
          to: "/examples/projects",
          search: { ...search, q: draft.text, page: 1 },
        })
      }}
    >
      <Input type="hidden" name="sort" value={search.sort} />
      <InputGroup className="max-w-sm">
        <InputGroupInput
          type="search"
          id={FIELD}
          name="q"
          maxLength={100}
          ref={(input) => {
            if (input && input.value !== draft.text) {
              setDraft({ visit, text: input.value })
            }
          }}
          value={draft.text}
          onChange={(event) => {
            setDraft({ visit, text: event.target.value })
          }}
          aria-label={m.projects_search()}
          placeholder={m.projects_search()}
        />
        <InputGroupAddon align="inline-end">
          {search.q && (
            <ClearSearch
              search={search}
              className={cn(
                buttonVariants({ variant: "ghost", size: "icon-xs" })
              )}
              aria-label={m.projects_clear()}
            >
              <IconX aria-hidden="true" />
            </ClearSearch>
          )}
          <InputGroupButton
            type="submit"
            size="icon-xs"
            aria-label={m.projects_search()}
          >
            <IconSearch aria-hidden="true" />
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
    </SearchForm>
  )
}
