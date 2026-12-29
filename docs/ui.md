# User interface

How to build and change what users see. The skill `ui-flow` holds the stages from idea to review, and the skills for each; this guide holds the facts they need. [The look of this product](product/design-system.md) says what the owner chose: read it first.

## Where a decision goes

| Decision                                     | Put it in                                                                                                                                    |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| A color                                      | a token in `packages/ui/src/styles/globals.css`: a light and a dark value, its `-foreground` pair, and a `--color-*` line in `@theme inline` |
| A font                                       | its package and CSS `@import` in `globals.css`, then `--font-*` in `@theme inline`. See [Fonts](#fonts)                                      |
| A corner radius                              | `--radius` in the same file                                                                                                                  |
| The look of a shared control                 | a `variant` or `size` of the component in `packages/ui/src/components`                                                                       |
| The layout of one screen                     | the component in `features/<name>/components`                                                                                                |
| Text                                         | [messages](language-and-search.md#write-text)                                                                                                |
| Why this product looks and sounds as it does | `docs/product/design-system.md`. Name the tokens, do not copy their values                                                                   |

## Fonts

The fonts are Geist, from Vercel's `geist` package. `globals.css` imports its plain CSS files. Its `geist/font/*` entries are for Next.js only.

| Class                    | Use it for                                                                                         |
| ------------------------ | -------------------------------------------------------------------------------------------------- |
| `font-sans`, the default | all text and controls                                                                              |
| `font-mono`              | code, and values that people compare or copy. `<code>`, `<pre>` and `<kbd>` have it already        |
| `font-serif`             | at most one heading on a page, `text-3xl` or larger. Never controls, body text or `--font-heading` |

- Geist Serif has one weight. `font-medium` and `font-bold` do nothing on it, because `globals.css` turns the fake bold off.
- There is no italic file. Import one before you use `italic`.
- A font downloads only when a page uses it. We do not preload: in our test the first text then came a quarter of a second later.
- Do not run `shadcn add font-geist`. It installs the Fontsource version, and 6.0.0 draws the two marks of `ấ` or `ề` on top of each other in Chromium ([fontsource#1986](https://github.com/fontsource/fontsource/issues/1986)).
- Geist Sans and Mono have no `₫`, so it comes from a font of the system. Look at it before you show prices.
- After a change to a font, look at `ấ ầ ẩ ẫ ế ề ố ₫` in Chrome. A font can hold every letter and still draw it wrong.

## Steps for each kind of work

Every kind ends with [Before you finish](#before-you-finish). A skill with a slash, such as `/variant`, or `/interface-review` for a diff, starts only when a person types it: offer it, and go on without it.

### Change a detail

Load the one skill that owns the topic, make the change, and look at it in the browser.

| Topic                                  | Skill                  |
| -------------------------------------- | ---------------------- |
| Surfaces, borders, shadows, icons      | `better-ui`            |
| Spacing, grouping, small screens       | `better-layout`        |
| Text size, weight, wrapping            | `better-typography`    |
| Colors and contrast                    | `better-colors`        |
| Animation                              | `better-motion`        |
| Keyboard, focus, forms, screen readers | `better-accessibility` |
| Wording                                | `better-writing`       |
| Long, missing or odd data              | `break-ui`             |
| Content that jumps                     | `fix-layout-shift`     |
| Touch and phones                       | `mobile-native`        |
| How good products solve it             | `ui-research`          |

### Build a screen

1. Say what the user comes to do, and list the states:
   - to read: normal, empty, failed, no access, very long text; loading when data arrives after the page
   - to write: sending, closed while sending, no answer, refused, and [what to say then](forms.md#show-a-failed-write); [session ended, another person signed in](auth.md#two-people-in-one-browser)
2. Build it with [Add a feature](add-a-feature.md) and the components in `packages/ui`. Add a missing one as described below.
3. Build every state from step 1, also those a design does not show.

### Add or change a shared component

1. Look in `packages/ui` first: it holds almost every shadcn component, with fixes for contrast, focus and the security policy. Use `toast` there, not `sonner`, which the policy blocks. For anything else, load `shadcn` and [add it](../README.md#components).
2. Give a new look a `variant`, not a class from the app. When a component of your own collects boolean props, or its parts must share state, load `vercel-composition-patterns`.
3. Read what `shadcn` added. Never let it overwrite an existing file: that drops the fixes, and `git diff` shows it. Then run `pnpm exec vp check --fix` for the format.
4. Pass every text it shows. Some components carry English words, such as "Close", "More" or "Loading", and give the text a screen reader hears.
5. Check it with `better-accessibility`: keyboard, focus, name, contrast. shadcn's defaults do not always reach 4.5:1.

### Set the theme of a product

1. Choose the direction, then the tokens with `better-colors` and `better-typography`, or apply a preset with `shadcn`.
2. Change them in `globals.css`. Keep shadcn's token names, because its components use them, and keep the dark values in [`@variant dark`](language-and-search.md#theme).
3. Write the reasons in `docs/product/design-system.md`.

### Group things

| Use                       | For                                                                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `Page`, `PageHeading`     | every screen: `PageHeading` from `@workspace/core` takes the title and at most one sentence as `lead`, then the content                |
| `Frame`                   | things that belong together: a tray with its title in `FrameHeader` and one or more `Card` panels. Never a frame in a frame            |
| `Card`                    | one panel, alone or in a frame. A table goes straight into it, without `CardContent`                                                   |
| `StatePage`               | a page that is one message: error, not found, no access. Inside a page, use `Empty`. The landing and the sign-in use web's `EntryPage` |
| `ButtonLink`              | a link that looks like a button. `aria-current` marks the chosen one                                                                   |
| `ToggleGroup` `segmented` | two to five choices that apply at once                                                                                                 |
| `Table`                   | facts, one per row, each name a row header: see Account                                                                                |
| `Item` `variant="panel"`  | one setting: its name and hint on one side, its control on the other. See Preferences                                                  |

A surface that sits inside another with a small gap has the outer radius minus the gap, so a field at the edge of a `Card` uses `InputGroup` `variant="panel"`.

A focus ring keeps its full color: at half strength it misses 3:1.

### Open something over the page

| Use                | For                                                                                                                                                    |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `ResponsiveDrawer` | a form that creates or changes something, or the details of one row. It comes from the bottom on a phone and stands at the right side of a wide window |
| `AlertDialog`      | a question that needs an answer before anything else happens, such as "Delete this project?". A swipe or a press outside does not answer it            |
| `DropdownMenu`     | actions of one thing                                                                                                                                   |
| `Popover`          | a small choice beside its button that nobody has to finish                                                                                             |

A form with more than about eight fields, or one that people share as a link, is a page. Lint refuses `Dialog` and `Sheet` in an app.

`new-project-dialog.tsx` is the example. `ResponsiveDrawer` needs `open` and `onOpenChange`: only a drawer whose state the app holds stays open on [a second Back of Android](forms.md#in-a-drawer). It may also be mounted open, without a `DrawerTrigger`. Put the fields in `DrawerBody`, which scrolls, and the buttons in `DrawerFooter`. [In a drawer](forms.md#in-a-drawer) says when the text stays and when the drawer may not close.

## When lint stops you

`pnpm check` runs [Outtrue](https://interfaces.dev/lint-rules). Its message names the class or the prop.

| It says                                                   | Do this                                                                                 |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| `no-raw-values`: a hard-coded length or color             | use the step it names; make a value that returns a token                                |
| `known-tokens`: the theme has no such color               | fix the name, or add the token                                                          |
| `semantic-tokens-only`: a palette color such as `red-500` | use the token for that meaning                                                          |
| `layout-only-classname`: a class restyles a component     | add a variant in `packages/ui`; from the app, pass only size, margin and position       |
| `markup/components-only`: a raw HTML tag in an app        | use the component it names, or add it to `packages/ui`                                  |
| `markup/layout-only`: a look on a plain element or a link | use a component or a variant of `packages/ui`; an app's own class only places and sizes |
| `wrapped-libraries` or `@base-ui/`: a direct import       | use or add the component in `packages/ui`                                               |
| `icon-button-label`: a button without a name              | add an `aria-label` from the messages                                                   |
| `text-contrast`: text too close to its background         | use the matching `-foreground` token, or change the token                               |

Waive a rule only when it is wrong at that spot: `// oxlint-disable-next-line outtrue/<rule> -- <reason>`. Between JSX elements, write it as `{/* … */}`.

The components in `packages/ui` keep shadcn's own classes, so many of the class rules are off there. The list and the folders are in `vite.config.ts`.

## Before you finish

Lint reads classes in the source. It does not see the page. Open it with the `verify-web` skill.

Check the look on a production build: `pnpm --filter web build`, then `pnpm --filter web preview`. The [content security policy](operations.md) is stricter there than in `pnpm dev`, and it can remove styles that a component adds itself.

- [ ] Every state from your list, not only the normal one.
- [ ] From 320 to 1440 px: nothing overflows. The text of every language and a very long name still fit.
- [ ] Every control has its room, also the background that shows only in a state: [look at the x-ray](#see-the-hidden-boxes), and add a new page to `apps/web/e2e/state-boxes.spec.ts`.
- [ ] Nothing moves by itself. Add a new page to `apps/web/e2e/layout-shift.spec.ts`, which loads each one with late fonts and scripts. It counts pixels, down and to the side apart, for each element that was in the window, and a move there and back too, and beside them the score of the browser, for a large block that moves a little. It does not see text that grows without moving a neighbour, a narrow thing that moves up to 16 px to the side, nor what moves after a click: try an error at a field, a label that changes and a late answer yourself.
- [ ] Light and dark: measure the contrast of each text. Lint compares a text color only with a background on the same element.
- [ ] Keyboard only: the focus is visible and moves in reading order.
- [ ] Movement stops when the system asks for reduced motion; fades and spinners may stay. `globals.css` does this for every CSS transition and for the `tw-animate-css` classes. Movement from JavaScript or your own `@keyframes` needs its own check.
- [ ] Controls that need JavaScript are disabled [until the page is ready](forms.md#build-a-form).
- [ ] Headings go down one level at a time. A notice that is not urgent has `role="note"`; shadcn's `Alert` is `role="alert"`.
- [ ] Every shortcut the page shows works.
- [ ] One main action stands out, and things that belong together stand together.
- [ ] The text says what happens, in every language. The tab shows the page's own title, from `head` in the route.

## See the hidden boxes

A ghost button, a menu item and an icon button have a background that shows only under the pointer. In a picture at rest they look like bare text, so nobody sees that two of them collide or that one hangs unevenly in its corner. Judge padding and gaps from the x-ray: blue is the content, pink the padding, the red line the box.

- **All screens**: `pnpm --filter web test:e2e state-boxes` puts one picture for each screen, at 1280 and 390 px, into the folder `test-results` of `apps/web`. Open them.
- **One page in a browser**: apply `apps/web/e2e/helpers/x-ray.css` as a stylesheet. Our security policy refuses a `<style>`, so run `const s = new CSSStyleSheet(); s.replaceSync(css); document.adoptedStyleSheets = [s]`.

The same test measures: controls that overlap, a control outside its surface, an icon that is not as far from one edge of a corner as from the other, and a hidden box whose text is not in line with its frame or its column. It does not judge gaps between groups, the color of a hover, or a focus ring that is cut off.

How such a box lines up: [Hidden boxes](product/design-system.md#decided).

## When a skill and this repository disagree

The repository wins. These skills are written for any React project, so expect this:

| The skill suggests                                                                                    | Here                                                                                                  |
| ----------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- |
| An effect or a timer                                                                                  | CSS, or the event handler. Lint stops both in the apps                                                |
| `motion/react`                                                                                        | CSS and `tw-animate-css`. `motion` is not installed; adding it is a decision of the product           |
| Exact pixels, shadows or colors                                                                       | the nearest step or a token                                                                           |
| Other names for the color tokens                                                                      | shadcn's names                                                                                        |
| Never disable a submit button, or `aria-disabled` while sending                                       | leave it enabled for wrong input; `disabled` until the page is ready and while sending                |
| `build-design`: leave out states the design does not draw, or write a missing component in the screen | build every state; add the component to `packages/ui`                                                 |
| Lucide icons, Radix                                                                                   | Tabler icons, Base UI                                                                                 |
| `npx`                                                                                                 | `pnpm dlx`                                                                                            |
| Title Case for headings and buttons                                                                   | only the first word has a capital                                                                     |
| `break-ui`: a switch in the app between demo and worst-case data, and a stop before the fixes         | the values go into `apps/web/scripts/fake-backend.ts`; fix, and ask only about a choice of taste      |
| `fix-layout-shift`: its own harness, `npm i`, videos                                                  | `apps/web/e2e/layout-shift.spec.ts`; its catalog of causes and fixes holds                            |
| `mobile-native`: the whole "Baseline" for every app                                                   | only the line that cures a fault you have. `globals.css` has the tap rules, `hover:` is safe on touch |
| `emil-design-eng`, `improve-animations`, `animate-expo`                                               | not installed: `better-motion` owns movement and its values                                           |
| `ui-research`, `break-ui`: `prototype` for several versions                                           | the compare stage of `ui-flow`                                                                        |
| `nuqs` for state in the URL                                                                           | the search params of [the router](data.md#keep-filters-in-the-url)                                    |

## Skills to handle with care

- **`/variant`, `/break`, `/state-machine`** add temporary code and routes. Remove them before you commit; `git status` shows what is left.
- **`/viewport-audit`** takes long, edits the code it finds at fault, and saves its screenshots outside the repository. It adds an overflow test here; keep it or remove it on purpose. Its script imports `playwright`: this repository has `@playwright/test`.
