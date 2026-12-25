# Review

Budget: R1 full, then up to two scoped rounds. Base `a561bcf75c460612b3b85c3d5c14401c96d1ddc8`, R1 snapshot `b8efdd0e27a99a191e82b19a3c0d2eb9a3f92cc1`.

## R1, full: must 1, should 3, minor 0. Verifier: fail S9, S11, T6

| Finding                                                    | From                 | Result                                                                                                                                       |
| ---------------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| A click on "Try again" before the scripts run is lost      | R1 must, S9          | fixed: the button is disabled until the page is ready, like every other button                                                               |
| Text typed while a project is saved is deleted             | R1 should            | fixed: the form empties only when the name is still the one sent                                                                             |
| A rejected value cannot be sent again unchanged            | R1 should            | fixed, two causes: Enter was blocked by the old message. A click was lost because leaving the field removed the message and moved the button |
| `fieldErrors` blames a field that the backend did not name | R1 should            | fixed: when the backend names fields, only those get a message                                                                               |
| "Remove the examples" ends with a failing `pnpm test`      | S11, T6              | fixed in `docs/add-a-feature.md`, step 6                                                                                                     |
| The message of the last failure stays beside a field error | seen by the verifier | fixed in all three forms                                                                                                                     |
| An upgrade of one router copy installs without an error    | seen by the verifier | `docs/operations.md` says so; the e2e test "the browser keeps the page the server sent" finds it                                             |

Every code fix had a test that failed first.

## R2, scoped (from `b8efdd0`, snapshot `006014c02395da1550ea9452347e988f508f9c0a`): must 0, should 1, minor 0

All seven items above are closed. New: a failed save disappeared when the visitor emptied the field meanwhile, because `onSubmitInvalid` ran after it. Fixed with `onSubmitCapture` in all three forms and in `docs/forms.md`, failing test first.

Verifier rerun: S9, S11 and T6 pass. The "Remove the examples" steps end with check, knip, test and e2e (71) green.

## R3, scoped (from `006014c`): must 0, should 0, minor 0. Verdict: ship

## Checks on the final code

`pnpm check`, `pnpm knip` and `pnpm test` exit 0. `E2E_KEYCLOAK=1 pnpm test:e2e`: 105 passed in 28 s. The Docker image was built and passed `scripts/check-image.sh` before the review fixes, which touch no file of the build setup.

Not run: CI on GitHub, a Vercel deployment, a real screen reader, the two real backends (only their error formats, imitated).
