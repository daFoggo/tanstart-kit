# Spec: faults that say nothing

Status: approved by delegation (owner, 2026-12-28: "cứ đề xuất mà làm đến khi xong tất cả mọi thứ"). Source: the architecture pass on `d4b1e2f`, and a fault its builder found. Record: none

## Intent

The owner asked for a better architecture and for a base that other projects start from. A fresh pass found places where a forgotten step or a lost answer gives no sign at all: the visitor is sent in a circle, the next person sees somebody's cookie, a typed text is gone. Outcome: each of them is prevented, or names its cause.

Out of scope: the shape of the saved session; an option for the lifetime of a redirect sign-in (one such provider exists); any new look.

## Requirements

1. A session whose provider the app does not have (for example Keycloak set on web only) does not send the visitor round in a circle between the dashboard and web's sign-in. The visitor arrives at the sign-in page and can use it, and the app that lacks the provider writes one line for the request that names the provider, not the user. The session is marked as ended (`ended.add`), never cleared: clearing deletes the record in Redis that the other app still uses, so one app with a missing variable would sign people out of the app that works. The line has the form of the other `[auth]` lines: an `Error` with a note, so that it is JSON with a `requestId`, and `docs/operations.md` names it. Signing in with a provider that both apps have works from there. First reproduce the circle with the built apps on the unchanged code. If there is no circle, only the line stays. Proved by: a unit test, and the same requests before and after.
2. The cookies that belong to one person stand in one list in `packages/auth/src/personal-cookies.ts`. Sign-in and sign-out clear every cookie of the list, always at the path `/`; the guide says that such a cookie must be set with that path. `docs/add-a-feature.md` says to add a person's cookie there, and names that file in "Remove the examples". A project that removes the example has an empty list, and its tests stay green. Proved by: a unit test for each of the two moments with two cookies of its own in the list; and a browser test that belongs to the example and is removed with it: after one person signs out, and after another signs in, the name is gone.
3. A field of the project form that the backend can reject and that is missing from the texts of `fieldErrors` is a type error, and `docs/forms.md` teaches it that way. `fieldErrors` takes the names as a type argument already, `fieldErrors<keyof NewProject>(…)`: only the call and the guide change, unless the trial shows that it does not work. Proved by: a trial with a second field in a copy, before and after.
4. Text typed in the project dialog while a save runs is not lost when the answer never comes and the dialog is closed and opened again: it opens with what the person last saw in the field. The same after a save that was not sent because the browser was offline: today that text is lost too. Two promises stay as they are: after a refused save the dialog opens empty, and closing shows the list only when the project may exist, so not after an offline save. First reproduce the loss in the browser. Proved by: a browser test that failed first.
5. The dashboard's sign-in address (`apps/dashboard/src/lib/return-address.ts`) takes the languages from `locales` of Paraglide instead of naming `vi`, and "Add a language" in `docs/language-and-search.md` loses that step. Proved by: its unit tests, with every language that is not the base one.
6. `docs/apps.md` says how to add an app: what to copy and every place that must know the new app, with what happens when one is forgotten. The comment in `apps/web/.env.example` names `instance.server.ts` too, where the check for a provider is now. Proved by: reading each place in the code.

## Safe because

1 changes only the answer to a session that is treated as no session today; it never gives access. By the code web's sign-in stays open when the address has `error=ended`. Proven with the built apps and a stand-in for the second provider: on the unchanged code the browser gave up after 19 redirects and the dashboard logged nothing; after the change the third answer is the sign-in page, each request writes one line, and web is still signed in. Both losses of requirement 4 were seen in the browser too.

## Areas of concern

- 1: who could abuse it. The provider's name comes from the sealed cookie, so a visitor cannot choose it. The line must not hold the user, and must not repeat for the parts of one request.
- 1: a provider that was removed on purpose leaves such sessions for a while; each request then writes a line until the person signs in again. Accepted.
- 2: clearing a cookie at sign-in is what keeps one person's data from the next. A list that loses the cookie of the example by mistake turns the browser test of the example red.
- 4: the kept text lives in the page only, never in storage.

## Fresh read

Understood as: six fixes for faults without a sign: a redirect circle when one app lacks the provider of a session, a list for the cookies of one person, a type error for a missing field text, text kept after a save without an answer, languages from the settings, a guide for a new app. Points: 8, used: 8. Different from what the owner asked: they asked for a better architecture in general; these six come from an audit, not from them. Added after the read: the offline save in 4.

Found while building, outside this change: another `SESSION_SECRET` in one app gives the same circle, without a line. The guide of requirement 6 names it.
