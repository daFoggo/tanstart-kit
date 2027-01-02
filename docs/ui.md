# User interface

The skill `ui-flow` holds the order of interface work; this page holds the facts. [The look of this product](product/design-system.md) says what differs from stock shadcn, and why: read it first.

## Where a decision goes

| Decision                                     | Put it in                                                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| A color                                      | a token in `packages/ui/src/styles/globals.css`: a light and a dark value, its `-foreground` pair, and a `--color-*` line in `@theme inline` |
| A font                                       | its package and CSS `@import` in `globals.css`, then `--font-*` in `@theme inline`. See [Fonts](#fonts)                                      |
| A corner radius                              | `--radius` in the same file                                                                                                                  |
| Something shadcn does not have               | a component in `packages/ui/src/custom`, put together from stock ones                                                                        |
| The look and layout of one screen            | the component in `features/<name>/components`                                                                                                |
| Text                                         | [messages](language-and-search.md#write-text)                                                                                                |
| Why this product looks and sounds as it does | `docs/product/design-system.md`. Name the tokens, do not copy their values                                                                   |

`cn` drops a custom text size such as `text-title` when a text color comes after it (and the color when the size comes last), because it reads both as colors: write the size as `text-(length:--text-title)`, which it keeps.

Each app's `src/styles.css` names the folders that Tailwind reads for class names: its own `src`, and those of `packages/core` and `packages/ui`. `globals.css` reads none, so a class written anywhere else is not in the app's CSS.

## Fonts

The fonts are Geist, from Vercel's `geist` package. `globals.css` imports its plain CSS files; its `geist/font/*` entries are for Next.js only.

| Class                    | Use it for                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| `font-sans`, the default | all text and controls                                                                              |
| `font-mono`              | code, and values that people compare or copy. `<code>`, `<pre>` and `<kbd>` have it already        |
| `font-serif`             | at most one heading on a page, `text-3xl` or larger. Never controls, body text or `--font-heading` |

- Geist Serif has one weight. `font-medium` and `font-bold` do nothing on it, because `globals.css` turns the fake bold off. There is no italic file: import one before you use `italic`.
- A font downloads only when a page uses it. We do not preload: in our test the first text then came a quarter of a second later.
- Do not run `shadcn add font-geist`. It installs the Fontsource version, and 6.0.0 draws the two marks of `ấ` or `ề` on top of each other in Chromium ([fontsource#1986](https://github.com/fontsource/fontsource/issues/1986)).
- Geist Sans and Mono have no `₫`, so it comes from a font of the system. Look at it before you show prices.
- After a change to a font, look at `ấ ầ ẩ ẫ ế ề ố ₫` in Chrome.

## Build a screen

1. Say what the user comes to do, and list the states:
   - to read: normal, empty, failed, no access, very long text; loading when data arrives after the page
   - to write: sending, closed while sending, no answer, refused, and [what to say then](forms.md#show-a-failed-write); [session ended, another person signed in](auth.md#two-people-in-one-browser)
2. Build it with [Add a feature](add-a-feature.md) and the components in `packages/ui`.
3. Build every state from step 1, also those a design does not show.

## Add or change a shared component

`packages/ui/src/components` holds files exactly as `shadcn` writes them, and only those that something imports. Two are there for what comes next: `code-block` for the website, `alert-dialog` for [questions](#open-something-over-the-page). Lint and the formatter leave the folder alone, as they do `hooks` and `lib`.

1. Look in `packages/ui/src/components` and `packages/ui/src/custom`. Take what is missing from shadcn:

   ```bash
   pnpm dlx shadcn@latest add <name> -c packages/ui
   ```

   On Windows, do not run it below a folder with a dot in its name, such as a worktree in `.t3`: `shadcn` cuts the path at that dot and writes into the folder above it, your home folder for one. Clone the repository somewhere else, run it there and copy the files.

2. Never edit a file in `components`. The next `add -o` takes the edit away, and nobody sees it. What is needed on top goes elsewhere:
   - one place needs another layout: `className` there
   - several places need the same composition, behaviour or translated name: a component in `packages/ui/src/custom/<name>.tsx`, which has the lint rules of our own code
   - a color misses the contrast: [the token](product/design-system.md#what-differs-from-shadcn)
3. Pass every text that it shows or that a screen reader says. Stock parts carry English names, such as "Close", "Toggle Sidebar", "breadcrumb" and "Go to next page". Use `aria-label`, or your own part as `custom/toaster.tsx` does. `apps/web/e2e/own-language.spec.ts` reads every page in Vietnamese and refuses these words: add your page, and open what it opens.
4. Some stock components add a `<style>` that our [security policy](operations.md#content-security-policy) blocks without a nonce:
   - `input-otp`: pass `nonce={useNonce()}`, with `useNonce` from `@workspace/ui/custom/csp`
   - `chart`: leave `color` and `theme` out of its `config`, then it writes no `<style>`. Give the color to the shape, as in `fill="var(--chart-2)"` of a `Bar`; the token follows light and dark. Your feature imports the shapes from `recharts`, so add that to the app too, in the version that `packages/ui/package.json` names: `pnpm --filter dashboard add recharts@<version>`
   - `sonner` cannot take a nonce: use `toast`
5. To see that nothing was edited, commit, run `pnpm dlx shadcn@latest add -y -o <every name in the folder> -c packages/ui`, and look at `git diff`: it is empty until shadcn changes a component. Take such a change on purpose, in its own commit.

A link that looks like a button is a link with the classes of one, `<Link className={cn(buttonVariants({ variant: "outline" }))}>`, as [shadcn writes it](https://ui.shadcn.com/docs/components/base/button). `Button` with `render` calls a link a button. Without `cn` the border of `outline` is missing, so lint asks for it.

## Set the theme of a product

Choose the tokens with `better-colors` and `better-typography`, or apply a preset with `shadcn`. Change them in `globals.css`, keep shadcn's token names and the dark values in [`@variant dark`](language-and-search.md#theme), and write the reasons in `docs/product/design-system.md`.

## Group things

| Use                   | For                                                                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `Page`, `PageHeading` | every screen: `PageHeading` from `@workspace/core` takes the title and at most one sentence as `lead`, then the content                |
| `Card`                | things that belong together. Never a card in a card                                                                                    |
| `Table`               | facts, one per row. A list stands in one `rounded-lg border`, or in a `Card` without one. `sm:table-fixed` keeps its columns still     |
| `FieldGroup`, `Field` | the fields of a form, and settings: a name and a hint on one side, the control on the other. See Preferences                           |
| `ToggleGroup`         | two to five choices that apply at once                                                                                                 |
| `StatePage`           | a page that is one message: error, not found, no access. Inside a page, use `Empty`. The landing and the sign-in use web's `EntryPage` |

## Open something over the page

| Use            | For                                                                                                                        |
| -------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `Dialog`       | a form that creates or changes something, or the details of one row                                                        |
| `AlertDialog`  | a question that needs an answer before anything else happens, such as "Delete this project?". A press outside is no answer |
| `DropdownMenu` | actions of one thing                                                                                                       |

A form with more than about eight fields, or one that people share as a link, is a page.

`new-project-dialog.tsx` is the example. [In a dialog](forms.md#in-a-dialog) says when the text stays and when the dialog may not close. `globals.css` lets a dialog that is taller than the window scroll.

## When lint stops you

`pnpm check` runs [Outtrue](https://interfaces.dev/lint-rules). Its message names the class or the prop.

| It says                                                   | Do this                                                                    |
| --------------------------------------------------------- | -------------------------------------------------------------------------- |
| `no-raw-values`: a hard-coded length or color             | use the step it names; make a value that returns a token                   |
| `known-tokens`: the theme has no such color               | fix the name, or add the token                                             |
| `semantic-tokens-only`: a palette color such as `red-500` | use the token for that meaning                                             |
| `markup/components-only`: a raw control or table          | use the component it names, or [add it](#add-or-change-a-shared-component) |
| `wrapped-libraries` or `@base-ui/`: a direct import       | use or add the component in `packages/ui`                                  |
| `markup/merge-variants`: `buttonVariants` without `cn`    | wrap it in `cn()`                                                          |
| `markup/no-reload`: `<a href="/projects">`                | use `Link`; for the other app, `localizeHref`                              |
| `icon-button-label`: a button without a name              | add an `aria-label` from the messages                                      |
| `text-contrast`: text too close to its background         | use the matching `-foreground` token, or change the token                  |

Waive a rule only when it is wrong at that spot: `// oxlint-disable-next-line outtrue/<rule> -- <reason>`. Between JSX elements, write it as `{/* … */}`. The stock files in `packages/ui` are not checked: see `generated` in `vite.config.ts`.

## Before you finish

Lint reads classes in the source, not the page. Open it with the `verify-web` skill, on a production build (`pnpm --filter web build`, then `pnpm --filter web preview`): the [content security policy](operations.md) is stricter there than in `pnpm dev`.

- [ ] Every state from your list.
- [ ] From 320 to 1440 px: nothing overflows. The text of every language and a very long name still fit.
- [ ] Nothing moves by itself. Add a new page to `apps/web/e2e/layout-shift.spec.ts`. It does not see text that grows without moving a neighbour, a narrow thing that moves up to 16 px to the side, nor what moves after a click: try those yourself.
- [ ] Add a new page to `apps/web/e2e/state-boxes.spec.ts` and `apps/web/e2e/own-language.spec.ts`.
- [ ] Light and dark: measure the contrast of each text. Lint compares a text color only with a background on the same element.
- [ ] Keyboard only: the focus is visible and moves in reading order.
- [ ] Movement stops when the system asks for reduced motion. `globals.css` does this for CSS transitions and `tw-animate-css`; movement from JavaScript or your own `@keyframes` needs its own check.
- [ ] Controls that need JavaScript are disabled [until the page is ready](forms.md#build-a-form).
- [ ] Headings go down one level at a time. A notice that is not urgent has `role="note"`; shadcn's `Alert` is `role="alert"`.
- [ ] Every shortcut the page shows works.
- [ ] The text says what happens, in every language. The tab shows the page's own title, from `head` in the route.

## See the hidden boxes

A ghost button, a menu item and an icon button have a background that shows only under the pointer. `pnpm --filter web test:e2e state-boxes` puts an x-ray picture of each screen into the folder `test-results` of `apps/web` (blue is the content, pink the padding, red the box) and measures overlaps, and icons that are not in the middle of their button. For one page, apply `apps/web/e2e/helpers/x-ray.css` with `const s = new CSSStyleSheet(); s.replaceSync(css); document.adoptedStyleSheets = [s]`.

## When a skill and this repository disagree

The repository wins. These skills are written for any React project, so expect this:

| The skill suggests                                                                                    | Here                                                                                                  |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| An effect or a timer                                                                                  | CSS, or the event handler. Lint stops both in the apps                                                |
| `motion/react`                                                                                        | CSS and `tw-animate-css`. `motion` is not installed; adding it is a decision of the product           |
| Exact pixels or colors                                                                                | the nearest step or a token                                                                           |
| A variant or an edit in the shared component                                                          | stock stays stock: `className`, or a component in `custom`                                            |
| Other names for the color tokens                                                                      | shadcn's names                                                                                        |
| Never disable a submit button, or `aria-disabled` while sending                                       | leave it enabled for wrong input; `disabled` until the page is ready and while sending                |
| `build-design`: leave out states the design does not draw, or write a missing component in the screen | build every state; take the component from shadcn or write it in `custom`                             |
| Lucide icons, Radix                                                                                   | Tabler icons, Base UI                                                                                 |
| `npx`                                                                                                 | `pnpm dlx`                                                                                            |
| Title Case for headings and buttons                                                                   | only the first word has a capital                                                                     |
| `break-ui`: a switch in the app between demo and worst-case data, and a stop before the fixes         | the values go into `apps/web/scripts/fake-backend.ts`; fix, and ask only about a choice of taste      |
| `fix-layout-shift`: its own harness, `npm i`, videos                                                  | `apps/web/e2e/layout-shift.spec.ts`; its catalog of causes and fixes holds                            |
| `mobile-native`: the whole "Baseline" for every app                                                   | only the line that cures a fault you have. `globals.css` has the tap rules, `hover:` is safe on touch |
| `emil-design-eng`, `improve-animations`, `animation-vocabulary`, `animate-expo`                       | not installed: `better-motion` owns movement and its values                                           |
| `interface-review`, `variant`, `break`, `prototype`                                                   | not installed: review a diff with `better-interface`, and compare by the order of `ui-flow`           |
| `nuqs` for state in the URL                                                                           | the search params of [the router](data.md#keep-filters-in-the-url)                                    |

`/viewport-audit` starts only when a person types it. It takes long, edits the code it finds at fault, saves its screenshots outside the repository, and imports `playwright`: this repository has `@playwright/test`.
