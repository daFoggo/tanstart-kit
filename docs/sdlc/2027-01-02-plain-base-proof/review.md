# Review: the proof of the plain base

Status: closed

Stage 7 of [the plan](../2027-01-02-plain-base/plan.md): the live visit, the audit before the release, and requirement 12 of [the spec](../2027-01-02-plain-base/spec.md). Base: `a9d5c78`. The audit was done by two fresh agents, requirement 12 by a third; the fixes by the agent that built the examples.

## Audit, no Must

| Point                                                    | Checked in the code                                                                                                                            | What was done                                                                                                                                                                                                                       |
| -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. After a deployment an open page cannot load a guide   | True: the router asked for the same dead address on each try                                                                                   | "Try again" loads the page again when a script is gone and the browser is online, and the text no longer speaks of the connection. Search and the code of an example do so at the second failure. Only a click reloads, so no loop. |
| 2. Web waits for ever for a dashboard that never answers | True, longer than 80 s                                                                                                                         | h3 has a `timeout` that ends with the headers: 60 s, then 504 with the static page. On Vercel nothing changes: the option does not stop Nitro from writing a rewrite.                                                               |
| 3. Packages skip the one-day wait                        | True, and more: pnpm only prefers an older version until `minimumReleaseAge` is written down. Without it, a version 17 hours old was installed | All exemptions are gone, since the youngest of the 848 versions in the lockfile was 37 hours old. The setting is written down.                                                                                                      |
| 4. Bad sign-in addresses write errors                    | True, three of three                                                                                                                           | `AuthRejected` at the start and a callback without a sign-in write nothing. Since the fresh read, the first such callback in a process writes one line.                                                                             |
| 5 to 8. Guides                                           |                                                                                                                                                | `auth.md`, `operations.md`, `data.md`, `README.md`                                                                                                                                                                                  |
| 9. `SECURITY.md`                                         |                                                                                                                                                | It names no address, so a new project can keep it. The start guide says to turn the reports on.                                                                                                                                     |

## Requirement 12: PASS

With the guides and skills alone, after the reset, a fresh agent built a list with search, filter, sort and pages, a form and a page for admins. `pnpm check`, `pnpm knip` and `pnpm test` exit 0, and 130 browser tests passed. What it stumbled on:

| Point                                             | What was done                                                                                                             |
| ------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| 10. A Windows clone without links fails two tests | Repeated here. The command stands beside `pnpm install` in both guides, and both tests name it.                           |
| 11. A page under another page                     | `findLast` in the header, and the sentence about `exact`.                                                                 |
| 12. Four columns on a phone                       | The header links wrap. That alone was not enough for four columns (26 px too wide), so the guide says to hide the fourth. |
| 13. A filter by a fixed choice                    | A section in `tables.md`, pasted into the example, with its test.                                                         |
| 14. Another kind of field                         | `ChoiceField` in `forms.md`, built on the toggle group, which the kit has; it has no `Select`.                            |
| 15. An e-mail that may be empty                   | The plain union already gives the right message; `create-app-form.test.ts` holds it.                                      |
| 16 to 19                                          | `add-a-feature.md`, `ui.md` and `verify-web`, `start-a-project.md`, `testing.md`                                          |

Left out on purpose: the format of money, and the notice about the peer `typescript`.

## Proof

| Requirement            | Status       | Evidence                                                                                                                                                                                                                                                                                                                    |
| ---------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The live address       | PASS         | 29 pages in 5 widths without an error, an overflow or a foreign request. The browser tests of the site against <https://tanstart-kit.vercel.app>: 261 of 265. Two network cuts passed on another try, one test used the cookie name of `http` and is mended (`4f17851`), one is only for localhost.                         |
| 12                     | PASS         | see above                                                                                                                                                                                                                                                                                                                   |
| 1                      | PASS         | `site.spec.ts` and `examples.spec.ts`, "after a deployment": failed before. Chromium, Firefox and WebKit were asked for a missing script: the router knows the words of all three.                                                                                                                                          |
| 2                      | PASS         | `dashboard-errors.spec.ts`, "never answers": failed before. An answer that took 66 s to end arrived whole.                                                                                                                                                                                                                  |
| 3                      | PASS         | `pnpm install --frozen-lockfile` in a fresh clone, the reset and `pnpm add` of `tables.md` pass. A version 17 hours old is refused by `add` and by the frozen install, and accepted once it is named.                                                                                                                       |
| 4                      | PASS         | `log.spec.ts`, "guesses": failed before. With a Keycloak that cannot be reached, `/auth/start` still writes its line.                                                                                                                                                                                                       |
| 11                     | NOT RUN here | The pages of the tests have no such pair. The third agent used the same change, and its tests passed.                                                                                                                                                                                                                       |
| The code of the guides | PASS         | Pasted into a fresh copy after the reset: check, knip and test exit 0; `tasks.spec.ts` and the four specs that measure pages, with the list, its filter and its empty state added. `ChoiceField` was tried in the dialog: one choice always stays, and a refusal from the backend shows its text and moves the focus there. |

At `d3bb422`: `pnpm check`, `pnpm knip` and `pnpm test` exit 0; all browser tests of web in Chromium and WebKit, 319 passed; those of the site with `CI=1`, 268 passed, the reset with the code of the guides among them. NOT RUN: `pnpm rehearse`, `vercel build`, Linux, Keycloak and Redis.

## Fresh read of `acab743`

Counts: must=0 should=2 minor=1

- Should, a reload after an await, when the person has gone on. Search: true, and it now reloads only at the address where it was asked. The code of an example: not repeated. Once its tab is closed, `refetch` of query-core 5.109.0 answers with an old result without an error, so nothing reloaded. The guard was added all the same, so that this does not hang on the library. `data.md` names the rule.
- Should, a sign-in that is broken for everybody left an empty log. The first callback without its cookie in a process writes a line that names `APP_URL` and `SESSION_SECRET`. `operations.md` says so.
- Minor, an `exact` entry is not marked on its detail pages. `add-a-feature.md` says so and names an address beside it.

The tests: "a search that fails late" failed 4 of 4 times on the old code. "code that fails late" passes on the old code; it failed 3 of 3 times once the code was made to reload always. "guesses" in `log.spec.ts` failed before. A first version of the two site tests failed for a wrong reason: Playwright drops `/favicon.ico` while `page.route` is on.

Results: `pnpm check`, `pnpm knip` and `pnpm test` exit 0; `site.spec.ts` and `examples.spec.ts`, 198 passed; `log.spec.ts`, `auth.spec.ts` and `nothing-set` of web in Chromium, 33 passed. NOT RUN: `pnpm rehearse`, `vercel build`, Linux, Keycloak and Redis.

## Left

- A guess can use up the one line of a process before a real fault does. The line is then there, but older than the fault.
- With a network that is connected but leads nowhere, `navigator.onLine` is true: "Try again" for a missing script then shows the browser's own page.
- Safari words a script that is answered with 200 and a wrong type differently. Our servers answer 404.
- With a sign-in that was really started, a forged callback still writes a line, because it looks like a failed sign-in.

## The sidebar of the site

Asked for by the owner after the live check: the sidebar moved a little when the page scrolled, and it should look as smooth as the docs of shadcn. Lane S: classes only, and the list scrolls to the open page.

- The header was 65 px high and both lists beside a guide stuck at 56 px, so they moved by 9 px. The header is 64 px now and both stick there. `sidebar.spec.ts` holds it at 1280 and 1920 px.
- From `docs-sidebar.tsx` of shadcn: no scrollbar, `scroll-fade`, a line that fades at its ends, entries as wide as their text. Left out: their `Sidebar` component, which brings Ctrl+B and folding.
- `scroll-fade` is an animation that follows the scroll and never ends, so the test of the dialog now waits only for those that follow the time.

`pnpm rehearse` at `0062231`: every step passed.
