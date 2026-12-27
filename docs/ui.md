# User interface

How to build, change and review what users see. This guide holds for every product. If `docs/product/design-system.md` exists, read it first: it says what this product chose.

## What the skills give you

The skills in `.agents/skills` hold rules for polish and correctness. They do not choose a look: without a direction the result stays close to shadcn's defaults. So settle the direction first, from a design, from a page you like with `/explain-interface <link>`, or by comparing three versions with `/variant`. Then let the `better-*` skills carry it out.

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

Every kind ends with [Before you finish](#before-you-finish). The skills named in the steps below are in `.agents/skills`. One with a slash, such as `/variant`, starts only when a person types it: an agent asks for it and says why.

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

### Build a screen

1. Say what the user comes to do, and list the states: normal, empty, failed, no access, very long text. Add loading when data arrives after the page.
2. Start from the source you have:
   - a Figma file or a screenshot: `build-design`
   - no design, and the direction is open: `prototype` for a whole screen, `/variant` for one piece of it
   - an interface you like: `/explain-interface` tells how it works
3. Build it with [Add a feature](add-a-feature.md) and the components in `packages/ui`. Add a missing one as described below.
4. Build every state from step 1, also those the design does not show.
5. [Review the screen](#review-a-screen).

### Review a screen

Use `better-interface` for a new screen with several parts. It loads the topic skills itself, which is a lot of text, so for a small static page use the one topic skill that fits. It only reports: fix what it finds, then look again. For a change to an existing screen, ask for `/interface-review`, which reviews the diff. For a quick check of the code of a few files, use `web-design-guidelines`: it lists faults by file and line, and does not open the page.

### Add or change a shared component

1. Look in `packages/ui` first: it holds almost every shadcn component, with fixes for contrast, focus and the security policy. Use `toast` there, not `sonner`, which the policy blocks. For anything else, load `shadcn` and [add it](../README.md#components).
2. Give a new look a `variant`, not a class from the app. When a component of your own collects boolean props, or its parts must share state, load `vercel-composition-patterns`.
3. Read what `shadcn` added. Never let it overwrite an existing file: that drops the fixes, and `git diff` shows it. Then run `pnpm exec vp check --fix` for the format.
4. Pass every text it shows. Some components carry English words, such as "Close", "More" or "Loading", and give the text a screen reader hears.
5. Check it with `better-accessibility`: keyboard, focus, name, contrast. shadcn's defaults do not always reach 4.5:1.
6. For a component with many states or unpredictable content, ask for `/break` (hostile content) or `/state-machine` (every state side by side).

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

Indigo (`primary`, `accent`) marks the main action, the chosen item and the focus. What the pointer is over is grey (`muted`). A focus ring keeps its full color: at half strength it misses 3:1.

## When lint stops you

`pnpm check` runs [Outtrue](https://interfaces.dev/lint-rules). Its message names the class or the prop.

| It says                                                   | Do this                                                                                                                     |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `no-raw-values`: a hard-coded length or color             | use the step it names; make a value that returns a token                                                                    |
| `known-tokens`: the theme has no such color               | fix the name, or add the token                                                                                              |
| `semantic-tokens-only`: a palette color such as `red-500` | use the token for that meaning                                                                                              |
| `layout-only-classname`: a class restyles a component     | add a variant in `packages/ui`; from the app, pass only size, margin and position, or put the class on an element around it |
| `wrapped-libraries` or `@base-ui/`: a direct import       | use or add the component in `packages/ui`                                                                                   |
| `icon-button-label`: a button without a name              | add an `aria-label` from the messages                                                                                       |
| `text-contrast`: text too close to its background         | use the matching `-foreground` token, or change the token                                                                   |

Waive a rule only when it is wrong at that spot: `// oxlint-disable-next-line outtrue/<rule> -- <reason>`. Between JSX elements, write it as `{/* … */}`.

The components in `packages/ui` keep shadcn's own classes, so many of the class rules are off there. The list and the folders are in `vite.config.ts`.

## Before you finish

Lint reads classes in the source. It does not see the page. Open it with the `verify-web` skill.

Check the look on a production build: `pnpm --filter web build`, then `pnpm --filter web preview`. The [content security policy](operations.md) is stricter there than in `pnpm dev`, and it can remove styles that a component adds itself.

- [ ] Every state from your list, not only the normal one.
- [ ] A 320 px and a wide window: nothing overflows. The text of every language and a very long name still fit.
- [ ] Light and dark. Lint compares a text color only with a background on the same element.
- [ ] Keyboard only: the focus is visible and moves in reading order.
- [ ] Movement stops when the system asks for reduced motion; fades and spinners may stay. `globals.css` does this for every CSS transition and for the `tw-animate-css` classes. Movement from JavaScript or your own `@keyframes` needs its own check.
- [ ] Controls that need JavaScript are disabled [until the page is ready](forms.md#build-a-form).
- [ ] Headings go down one level at a time. A notice that is not urgent has `role="note"`; shadcn's `Alert` is `role="alert"`.
- [ ] Every shortcut the page shows works.
- [ ] One main action stands out, and things that belong together stand together.
- [ ] The text says what happens, in every language. The tab shows the page's own title, from `head` in the route.

These reviews do not replace the code review. For a change to many screens, ask for `/viewport-audit` too.

## When a skill and this repository disagree

The repository wins. These skills are written for any React project, so expect this:

| The skill suggests                                                                                    | Here                                                                                        |
| ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| An effect or a timer                                                                                  | CSS, or the event handler. Lint stops both in `apps/web/src`                                |
| `motion/react`                                                                                        | CSS and `tw-animate-css`. `motion` is not installed; adding it is a decision of the product |
| Exact pixels, shadows or colors                                                                       | the nearest step or a token                                                                 |
| Other names for the color tokens                                                                      | shadcn's names                                                                              |
| Never disable a submit button, or `aria-disabled` while sending                                       | leave it enabled for wrong input; `disabled` until the page is ready and while sending      |
| `build-design`: leave out states the design does not draw, or write a missing component in the screen | build every state; add the component to `packages/ui`                                       |
| Lucide icons, Radix                                                                                   | Tabler icons, Base UI                                                                       |
| `npx`                                                                                                 | `pnpm dlx`                                                                                  |
| Title Case for headings and buttons                                                                   | only the first word has a capital                                                           |
| `nuqs` for state in the URL                                                                           | the search params of [the router](data.md#keep-filters-in-the-url)                          |

## Skills to handle with care

- **`/variant`, `/break`, `/state-machine`** add temporary code and routes. Remove them before you commit; `git status` shows what is left.
- **`/viewport-audit`** takes long, edits the code it finds at fault, and saves its screenshots outside the repository. It adds an overflow test here; keep it or remove it on purpose. Its script imports `playwright`: this repository has `@playwright/test`.
