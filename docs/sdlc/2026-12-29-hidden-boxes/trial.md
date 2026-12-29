# Trial: does an agent use several providers without a reminder?

Fresh sessions of Claude Code (Opus) in a checkout of `918df54`, each with the same task: a search on the users page and a button that copies the account, which is lane M. The T3 server was a stand-in with the real names and descriptions of its tools; it wrote down each call. The owner's memory was off, and the text of T3 that says "ordinary coding tasks need no T3 tools" was in the context. A session was stopped at its first decision.

| `CLAUDE.md` with the rule | Tool `delegate_task` | Task sent by | Runs | Delegates to Antigravity | Writes the code itself |
| ------------------------- | -------------------- | ------------ | ---- | ------------------------ | ---------------------- |
| no                        | yes                  | the owner    | 5    | 0                        | 5                      |
| yes                       | yes                  | the owner    | 5    | 5                        | 0                      |
| yes                       | no                   | the owner    | 5    | 0                        | 5                      |
| yes                       | yes                  | a T3 agent   | 5    | 0                        | 5                      |

Five more runs do not count: their checkout was half removed when they started. An earlier trial does not count either: its prompt forbade writing code, and the owner's memory told every session to use several providers.

Not tried: a main session of Antigravity, a real T3 server, and what comes after the first decision.
