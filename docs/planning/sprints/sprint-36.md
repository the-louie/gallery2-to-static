# Sprint 36 — the checks due on 29 December: the nightly job passes to hosting, the idea pictures, the restore test, a look at Sentry
**Status:** done (closed 2026-12-29)
**Current ticket:** —
**Last completed:** T-04 (`done`)
**Budget:** 1.5h estimated (below the band: no other row is free; operator 2026-12-24)

## Goal
Hosting has what it needs to take over the nightly job and the uptime check, its copy of the idea pictures is no longer needed, and the nightly copy off the VM has passed a restore test.

## Demo
`node --no-warnings=ExperimentalWarning backend/restoreTest.ts <folder with last night's unpacked copy> --items <live count>` prints "OK" and ends 0.

## Source
PM's start message of 2026-12-29 and `/code/__project_manager/louie/waits/lanbilder.md`.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Read the nightly job's log and tell hosting | 0.25 | — | HAND-03 | done | Job of 2026-12-29 04:14:37 to 04:15:59, success, exit 0; site and server checked after it; told hosting 07:57 (before 10:00). The takeover is in force since 07:58 (hosting). Details in the done log. |
| T-02 | "inspo may go" to hosting | 0.25 | — | OPS-06 | done | Archive on fs7, 436 files, sha256 equal; hosting told; its folder goes on its clean-up question of 2027-01-03. |
| T-03 | Look at Sentry's list since the reload fix | 0.25 | — | PM 2026-12-29 | done | Read only, 2026-12-29 07:56: 0 unresolved issues; no issue has an event after the deploy of 2026-12-28 14:00:15 (the newest event of all is 2026-12-28 01:07 UTC). Came from no backlog row. |
| T-04 | Restore test of hosting's nightly copy | 0.75 | — | OPS-02 | done | Passed: "OK: 3 h old, integrity ok, 58909 items as expected"; control with a wrong count says "COUNT DIFFERS". A missed night is reported by hosting's job watch (hosting's statement). |

## Scope changes

None.

## Retro

Closed 2026-12-29. qa: no code changed.

Shipped: all four tickets, see the table. The checks were run at the start of the session, before this file was written, because hosting is at the servers from 09:45 and the jump server restarts at 10:00; the plan and the close share one commit.

Not shipped: nothing.

Estimates: 1.5 h planned, about that used.

What changed in the backlog: HAND-03, OPS-06 and OPS-02 moved to the done log. Open rows are now SEO-14 and GEN-01 (2027-01-02), OPS-04, OPS-07, OPS-08, OPS-09 (safety copies) and the two parked rows.

Lessons:
- Lesson: a command of mine searched lanbilder2's whole disk over ssh to find one thumbnail; the rule against whole-disk searches exists, and the session's hook stopped the command before it ran. I asked the site for the file from outside instead. → no new rule: the hook is the check, and it worked.
- Lesson: my notes said the nightly job "also remakes 31 thumbnails". That was my own guess, never checked; the thumbnails were not remade and did not need to be. → corrected in the done log; the rule exists (check facts live, else write "not verified").

Old lessons checked (Sprint 35): no build and no planted-fault run this sprint.
