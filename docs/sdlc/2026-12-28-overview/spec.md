# The new overview of the dashboard

Status: lane M, approved by the owner on 2026-12-28, who chose version M of [the trial](../2026-12-28-ui-flow/trial.md).

A person who signs in wants to get back to work: see what is new, go on to the list, or start a project. Until now the overview showed a table of five projects, and a new project could only be started on the page of the projects.

## Requirements

1. "New project" stands beside the greeting and opens the same dialog as on the page of the projects.
2. The five newest projects are a list in the tray, each with its name, its owner and its date. A long name wraps and is not cut.
3. Below them, "All projects (35)" leads to the list. When the list fails, the link stays, without a number, and "Try again" as before.
4. Without a project the link is gone, because there is nothing to list; "New project" stays.
5. Who may not see the projects gets the reason, and neither the button nor the link, also while the list is asked for again.
6. It fits 320 px with large text, and 1280 x 720 without scrolling, in both themes and languages.

Proved by: `apps/web/e2e/dashboard.spec.ts`, `access.spec.ts` and `layout.spec.ts`.

Different from what the owner asked: nothing taken away. Requirement 4 was asked for by all four judges of the last round and told to the owner with the question.

## Areas of concern

- Who may not list projects perhaps may still create one. No backend says so today, so the button is hidden together with the list.
