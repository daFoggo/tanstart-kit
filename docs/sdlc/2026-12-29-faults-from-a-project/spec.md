# Spec: faults of the kit that its first project found

Status: approved, by delegation: the owner asked for these fixes and leaves the decisions to the agents. Lane M; the spec is saved because `apps/web/vite.config.ts` is a risky path. Source: the lessons of the first project built on the kit.
Different from what the owner asked: two of the five reports do not describe the kit. Neither app compresses anything, so the kit had no test that asked the wrong port. The sample code of the forms confirms in `onSuccess`, which is right; only the guide is silent where it matters. A third, the corner that was read while it moved, cannot happen here. Added: compression of web's own files, readable red text in two components, and a link check for the debt list.

## Intent

A project built on the kit met faults that come from the kit. They are fixed here, so that the next project does not meet them. Nothing of that project's own comes along: no look, no sign-in, no database.

## Requirements

1. Content wider than the space beside the menu scrolls in its own frame and does not widen the page. Proved by: `apps/web/e2e/layout.spec.ts`, a table of 1200 px in a window of 768 px.
2. Web sends its own scripts and styles of 1024 bytes or more compressed with Brotli or gzip, as the browser accepts. `docs/operations.md` says that the files under `/dashboard/**` arrive unpacked through web, and that the proxy in front has to compress them. Proved by: `apps/web/e2e/compression.spec.ts`, which asks web's address for the files of both apps.
3. `docs/forms.md` says where to confirm a save that is sent from `onSubmitAsync`, and why not in `onSubmit`. Proved by: a run of `FormApi`, see below; it is a guide, so no test.
4. The Git commands under "Take the files" in `docs/start-a-project.md` still run as written, leave the kit's old records behind, keep the lessons and the debt list, and give a commit that `tooling/check-sdlc.ts` accepts. Proved by: `tooling/__tests__/start-a-project.test.ts`, which reads the commands from the guide.
5. Red text on its own red tint has a contrast of at least 4.5:1 on the background, a card, a popover and a frame, in both themes, for every tint in `packages/ui/src/components`. Proved by: `packages/ui/src/__tests__/tokens.test.ts`.
6. Every path and link in `docs/sdlc/debt.md` exists. Proved by: `tooling/__tests__/docs-links.test.ts`.

## Design

1. `min-w-0` on `SidebarInset` in `packages/ui/src/components/sidebar.tsx`. It is a flex item, and without it a flex item is never narrower than its content.
2. `compressPublicAssets: { gzip: true, brotli: true }` in the Nitro options of web. Nitro then writes `.gz` and `.br` beside each file at build time and picks one by `Accept-Encoding`. The dashboard does not get it: only web asks it for files, and web would unpack them.
3. The sample in "Show what the backend rejects" gets the toast after `mutateAsync`, as `new-project-dialog.tsx` has it, and one sentence.
4. The test pushes `HEAD` as `main` into a bare repository and lets Git read that instead of the address of GitHub (`url.<base>.insteadOf`), so the commands stay as written and need no network. It runs in the kit only.
5. The hover tints of `badge.tsx` and `bubble.tsx` become 15%, and 25% in dark: the values that `button.tsx` has. The badge gets a dark hover tint of its own, because it had none. The test reads the tints from the components instead of naming two of them.
6. One more entry in the list of files that the test reads, and full paths in the debt list, because the test cannot check a bare file name. A project that removes an example then sees the lines about it fail, so the guide tells it to remove them.

## Approaches considered

- **Compress what the proxy forwards**: refused, it would be a compressor of our own. `fetch` in Node always unpacks, and `proxyRequest` of h3 offers no other client.
- **Compress nothing and only write the guide**: the proxy in front has to compress the dashboard's files anyway. But a project without the dashboard may have no such proxy, and web's own files cost one line.
- **Wait in the corner test as the project does**: refused. There a utility of its own animates `border-radius`. Here no component does: with the processor slowed down six times, the only transitions on the three pages of that test were of `opacity`.

## Safe because

- `fetch` in Node unpacks and h3 drops the header: a server that sent 13 bytes with `Content-Encoding: br` came out of `proxyRequest` as 5000 bytes without the header (h3 2.1.2, Node 26).
- `onSubmit` runs after `onSubmitAsync` returned `undefined`, which our sample does for a failure without a field, and does not run after it returned fields: seen with `FormApi` of the installed `@tanstack/react-form`.
- Only public files are compressed, at build time. Pages and answers with personal data are not, so compression cannot leak a secret by its size.

## Areas of concern

- On Vercel the build has `.gz` and `.br` files that nobody asks for, because Vercel compresses by itself. CI builds for Vercel, but does not deploy there.
- Red text on a `muted` surface under the mouse stays at 4.24:1 in light and 4.29:1 in dark. No screen of the kit has it.

## Fresh read

Understood as: six fixes in the kit: wide content scrolls beside the menu, web sends its own files compressed, the form guide shows where to confirm a save, a test runs the Git commands of the starting guide, lighter red hover tints keep red text readable, and the link test also reads the debt list. Points: 3, used: 3. Different from what the owner asked and added: see the top.

## Open questions carried forward

None.
