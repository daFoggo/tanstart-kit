# Spec: large text and Vietnamese sign-in texts

Status: approved by delegation (owner, 2026-12-28: "cứ đề xuất mà làm đến khi xong tất cả mọi thứ"). Source: the performance audit of 2026-12-28, finding 4, and the review of the sign-in texts. Record: none

## Intent

A person who sets the text of the browser to twice its size cannot reach the close button of the phone menu: the menu is 576 px wide on a screen of 320. Preferences and the account menu widen the page too. On a laptop it is probably worse: the styles count the width in `rem`, which grows with the text setting of the browser, and the script counts 768 px. Between the two, the sidebar is hidden and the phone menu is never drawn, so there is no navigation and no sign-out. On the Vietnamese Keycloak pages one sentence says something else than the English one. Outcome: at 200% text everything can be read and reached, and the Vietnamese sign-in pages say what the English ones say. At normal size nothing changes.

Out of scope: a new look, new breakpoints, `keepMounted` for the phone menu (it meets the target as it is).

## Requirements

1. With the default text size of the browser at 32 px, in windows of 768, 1024, 1280 and 1440 px, the navigation, the account menu and sign-out of the dashboard can be opened and used. The phone check in `packages/ui/src/hooks/use-mobile.ts` and the styles decide by the same width, whatever the text size. First reproduce the fault in the running app. Proved by: a browser test that failed first and sets the text size of the browser itself (in Chromium `Page.setFontSizes` of the DevTools protocol, or a launch setting), not the root font size in CSS. Folding and unfolding the sidebar at normal size stays as it is.
2. With that text size, at 320 and 390 px, in English and Vietnamese, no page of web, of the dashboard or of the Keycloak sign-in is wider than the window, with the phone menu open and with the account menu open too. The close button of the phone menu, the theme switch, the language switch and sign-out are inside the window or can be scrolled to, and can be clicked. The starting point is the diff in `C:/Users/Foggo/AppData/Local/Temp/perf/review-2-measured.md`, "Diff to apply: finding 4". Proved by: a browser test in `apps/web/e2e/layout.spec.ts` that failed first, with the open menus; for the Keycloak pages `apps/web/e2e/keycloak-pages.spec.ts`, which the coordinator runs with Docker afterwards, and before that the pages in the development view of the theme. **Corrected 2026-12-28**: the Keycloak pages already fit on the old code, so their test guards and does not fail first.
3. The two blemishes that this diff leaves are gone, if a plain class does it: the Vietnamese theme switch sticks 17 px out of its card at 320 px, and the second language button has no left border when it wraps. Otherwise they stay, with a picture in the record. Proved by: pictures.
4. At 100% every page of web, the dashboard and the Keycloak theme looks as before, in both languages and themes, also with the phone menu, the account menu and the project dialog open. Proved by: pictures before and after, equal.
5. Each Vietnamese text of `apps/keycloak-theme/src/login/i18n.vi.ts` that a person can meet on our sign-in pages says the same as the English text that our pages show, which is Keycloakify's with the changes in `i18n.ts`, in the words the two apps use. That includes the messages the server sends (`message.summary`: wrong password, locked account, expired link, lost cookie), not only the keys in the page code. Known: `doX509Login` stands before the name of a user, but says "with the role". Change only what is wrong or misleads, not what is a matter of taste. List each change with the English beside it. Proved by: the list in the record, `pages.test.tsx` and `i18n.test.ts`.
6. A locked account gets the same answer as a wrong password, in both languages: today the English text tells a stranger that the account exists and is locked, and the Vietnamese does not. So the English changes, in `i18n.ts`. Proved by: a test of the two texts in each language.

## Safe because

Only classes, one width check and texts change. The audit had 50 of 50 equal pictures at 100%, but only of the dashboard in the light theme: web, the Keycloak pages, which use the button group too, and the dark theme are `unproven` until the pictures of requirement 4. The fault of requirement 1 is `unproven` until it is reproduced: the reader saw the two checks disagree in Chromium, not in our app. **Settled 2026-12-28**: it happens in our app at all four widths, see [plan.md](plan.md).

## Areas of concern

- 2: `button-group`, `toggle-group` and `sidebar` in `packages/ui` are shadcn components that every app uses. A wrap must not start at 100%.
- 1: a text size in CSS does not change `rem` in media queries, the setting of the browser does; the tests must use the second. At 200% a phone of 320 px counts as less than any `sm`. A real phone is not tried.
- 1: the width check runs in the browser after the first drawing; a change must not make the page jump at normal size.
- 3: a class that fixes one language at one width only is worse than the blemish.

## Fresh read

Understood as: at 200% text on phones nothing is wider than the window and the menus can be used; wrong Vietnamese Keycloak texts are corrected. Points: 5, used: 5. Added after the read: the fault on laptops (1), the Keycloak pages (2, 4), the messages of the server (5), the English text of a locked account (6). Added during the build, from the verifier: the text of two buttons on web was cut off inside its card at 320 and 390 px, "Open dashboard" and "Continue with Keycloak". The page was not too wide, so requirement 2 did not name it, but its outcome is that everything can be read. Different from what the owner asked: they asked for the interface to be finished; large text and the locked account come from audits.
