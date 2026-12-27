# Tables

`features/projects` in the dashboard is the example: a list that the backend searches, sorts and pages. The URL holds the state, as in [Keep filters in the URL](data.md#keep-filters-in-the-url), and TanStack Table 9 turns it into headers and rows.

## Build a table

1. Put `q`, `sort` and `page` in the search schema. `sort` is an enum of the columns the backend can sort by, with `-` for descending.
2. Read the page with a query that has these values in its key.
3. In the loader, redirect to the last page when `page` is past the end.
4. Create the table outside its own state:

```tsx
const features = tableFeatures({ rowPaginationFeature, rowSortingFeature })

const table = useTable({
  features,
  columns,
  data: data.items,
  rowCount: data.total,
  manualPagination: true,
  manualSorting: true,
  state: { pagination, sorting }, // from the URL
})
```

- List only the features you use in `tableFeatures`. Each one adds code to the page.
- `manualPagination` and `manualSorting` say that the backend did the work. Without them, Table sorts and cuts the ten rows it has.
- Make the headers and the page controls `Link`s, not buttons. They then work before the page is interactive, and a link can be opened in a new tab.
- Set `aria-sort` on the sorted header, and show the direction with an icon as well.
- Put `TablePages` under the table and keep it there when nothing was found. It shows links when there is more than one page, and its text tells a screen reader how many rows there are.
- Take `PAGE_SIZE` and `lastPage` from `lib/pages.ts` in the dashboard.
- A new search or sort goes back to page 1.
- The search box holds its own text and takes the text of the URL again when the URL changes. With only a `defaultValue`, it shows the old search after Back.

A text field in the search schema needs `z.coerce.string<string>()`, because the router reads `?q=35` as a number.

Much of the advice online is for Table 8, which has other names (`useReactTable`, `getCoreRowModel`). Load `pnpm exec intent load @tanstack/react-table#getting-started` for this version.
