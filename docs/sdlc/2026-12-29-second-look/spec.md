# Spec: faults of the kit that an audit of its first project found

Status: approved, by delegation: the owner asked for these fixes and leaves the decisions to the agents. Lane M; the spec is saved because `packages/core/**` and `apps/dashboard/src/router.tsx` are risky paths. Source: the audit of the first project built on the kit, the points in it that name the kit. Base: `0a12438`.
Different from what the owner asked: see "Not done, and why". Added: a lint rule for a success toast in a form's `onSubmit`, because mistakes of that kind come back and this one had no guard, and three more places in `theme.spec.ts` and `new-project.spec.ts` that depended on a clock.

## Intent

The audit read the code of a project and traced some faults back to the kit. Each is checked against the kit's own code first. What is true is fixed here with a check that failed before; what is not is left and named.

## Requirements

1. The test of the server functions finds every use of `createServerFn` in `apps/*/src` and `packages/*/src`. A type argument or another name in the import does not hide a function. A use it cannot read, such as `const fn = createServerFn`, fails the test and is named. A guard inside a comment does not count. The list of open functions is by file, so the same name in another app is not open. Proved by: `tooling/__tests__/server-functions.test.ts`.
2. The test of the texts compares the languages of a folder without naming one, so a project without English can run it. Proved by: a run in a copy with `en.json` renamed.
3. The endpoint for browser errors takes a report without `Content-Length`, as a proxy may send it, and still refuses more than 16,000 bytes, also when the header is missing or false, without reading the rest. Proved by: `packages/core/src/request/__tests__/browser-errors.server.test.ts`, and `apps/web/e2e/log.spec.ts`, which sends such reports to both built apps.
4. No component of `packages/ui` has a text of its own, and no button that draws its own icon can be used without a name: the text is a required property, so leaving it out fails the type check. A plain `Button` with an icon as its child is not covered. Proved by: `react/jsx-no-literals` for `packages/ui`, the lint rule `markup/no-own-text` for what that one does not see, with its test in `tooling/__tests__/lint-markup.test.ts`, and `pnpm check`.
5. No end-to-end test sets a time limit of its own under 10 seconds, or holds a request for a number of milliseconds. Proved by: `tooling/__tests__/e2e-clock.test.ts`.
6. The dashboard loads ahead only the code of the pages in the menu of this person. What failed to load is tried again after the next page change, as before. A page outside the menu (a heavy editor) loads on the click. The pages of the menu still open without a connection. Proved by: `apps/web/e2e/connection.spec.ts`.
7. An alert dialog that is taller than the window scrolls. Proved by: `packages/ui/src/__tests__/dialogs.test.ts`, and a look at a low window.
8. A success toast in `onSubmit` of a form that sends from `onSubmitAsync` is refused by lint, with the place where it belongs. Without `onSubmitAsync`, a toast after an awaited save in `onSubmit` is right and stays allowed, and so is one in the `onSuccess` of a mutation. Proved by: `markup/confirm-after-answer` in `tooling/__tests__/lint-markup.test.ts`.
9. Small: types that no other file imports are not exported, Tailwind is a `devDependency` in the three apps, and the test of the browser errors gives the real clock back.

## Design

1. `parseSync` of `vite-plus`, which the root already has, gives the tree of each file. A function counts when it is a variable whose value is a chain that starts at `createServerFn`; its guard is an item of `.middleware([...])` in that chain. Any other use of the name is a use that cannot be read.
2. Each file is compared with the first file of its folder. "Reads the shared texts and its own" already compares the files with the languages in the settings.
3. The header still refuses early when it is too large. The body is read chunk by chunk, and what comes after the limit stays unread. It is not cancelled: the built server then never answered. The count of the flood stays before the body is read.
4. `DialogContent` and `SheetContent` need `closeLabel`, or `showCloseButton={false}`. `DialogFooter` shows its button when it has `closeLabel`. `Pagination`, `Breadcrumb`, `CarouselPrevious`, `CarouselNext`, `MessageScrollerButton`, `SidebarRail`, `ToastClose`, `AttachmentAction` and `ComboboxClear` need `aria-label`; `ComboboxTrigger` needs it or children; `PaginationPrevious` and `PaginationNext` need `text`, which is also their name; `Sidebar` and `SidebarTrigger` need `label`; `Carousel` and `CarouselItem` need `aria-roledescription`; `Calendar` needs `locale`, and all `labels`, because a locale of `date-fns` has none and the library then speaks English; `CommandDialog` needs `title` and `description`, and `CommandList` a `label`; the copy button of `code-block.tsx` needs `label` and `copiedLabel`; the four buttons of `Questionnaire` need `children`; `ComboboxInput` needs `triggerLabel`, or `showTrigger={false}`, and shows a clear button when it has `clearLabel`; `ComboboxChip` needs `removeLabel`, or `showRemove={false}`. `Spinner` is hidden from a screen reader unless it has `aria-label`. Texts inside an `aria-hidden` element go, nobody can hear them.
   `react/jsx-no-literals`, which the apps already have, finds a written text as a child or as a name. The new rule finds the two shapes that it misses: a text behind `??` or `? :`, and the default of a property whose name says that it is a text.
5. The held request waits for a promise that the test resolves after it has looked.
6. The menu becomes a list in `apps/dashboard/src/lib/menu.ts`. The same list draws the menu and names the pages to load, so they cannot differ. The router still loads them after each page change, now with the roles of the user in the query cache. For that `router.tsx` may import a feature, as a route may: a lint setting and the line in `docs/project-structure.md`. `docs/apps.md` says what is loaded ahead.
7. The three classes that `DialogContent` has.
8. A rule in `tooling/lint-markup.ts` for `apps`.

## Not done, and why

- Sizes and themes in the guides (m1): the kit has both themes, and `docs/ui.md` is right that `packages/ui` holds almost every shadcn component. The audit describes changes of the project.
- `showNames` of the language switch and the type `Session` (m2): both are used in the kit. `fieldErrors` of web is used by a test only; it stays, because it is one of the two parts that every form of an app is built from.
- `react-dom` of `packages/ui` (m3): Base UI asks for it as a peer, so the package must have it.
- The test of the database port (m9) and the test of the server routes (M4): the kit has neither.

## Safe because

- `loadRouteChunk` is what the router itself calls before it shows a page, and the test "the pages of the menu open without a connection" already covers what the old code was for.
- Both images install the development packages before they build: `Dockerfile` and `apps/keycloak-theme/Dockerfile` run `pnpm install` without `--prod`.
- Who could abuse 3: a page of this site can already send 60 reports a minute. A sender without the header now reaches the flood count, and at most 16,000 bytes and one chunk of it are read.

## Areas of concern

- The required properties break a project that uses these components when it takes the change. The type check names each place.
- A page that is not in the menu, such as the page of one item, does not open without a connection until it was opened once.

## Fresh read

Understood as: stricter tests for server functions, texts and end-to-end clocks; no text of their own in the shared components, and required names for icon buttons; browser errors without a length are accepted; the dashboard loads ahead only the pages in the menu; a tall alert dialog scrolls; two new lint rules. Points: 8, used: 8. Different from what the owner asked and added: see the top. A first try of the reader found no file, because the command that wrote it had been refused; it read nothing.

## Open questions carried forward

None.
