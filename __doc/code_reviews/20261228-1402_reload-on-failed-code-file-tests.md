# Test review: the page reloads by itself when a code file fails to load (Sprint 35 T-01)

Code: `frontend/src/utils/moduleLoadReload.ts` (new) and its use in `frontend/src/components/ErrorBoundary/ErrorBoundary.tsx`.
Tests: `frontend/src/utils/moduleLoadReload.test.ts` (new) and `frontend/src/components/ErrorBoundary/ErrorBoundary.test.tsx`.
Commands, run in `frontend/`: `npx vitest run src/utils/moduleLoadReload.test.ts src/components/ErrorBoundary`, the same with
`--coverage --coverage.include=<the two files>`, and `/code/Mesh-Health/planning/tools/break-check.py` with the fault lists
named below. The fault lists were not run sealed: the tests touch no network, mail, session or server (jsdom only).

## [QA Architect] First review

39 tests passed. 12 planted faults, 11 caught. Missed: the distance to the last reload without `Math.abs`. The test for a
clock that was set back passed either way, because a small step back gives a negative distance in both versions. What
`Math.abs` is for is the opposite case, a mark far ahead of the clock. Also missing: a test at the level of the error
boundary that shows several page loads in a row, and the browser that refuses every use of sessionStorage.

A first run of the fault list reported 0 of 12 caught, and a second "no result". Both were faults in my command, not in
the tests: the test command ended in a pipe, so its exit code was always 0, and the copy lacked `tsconfig.node.json`.

## [Senior Test Engineer] First round

Commit `T-01: test, five failing page loads give one reload, blocked storage gives none, a mark ahead of the clock does
not block`. 13 of 13 planted faults caught.

## [QA Architect] Second review

An independent reader (new agent, opus) tried to break the promise "never a loop, and no reload when storage is
blocked". Four cases held in no test, and the code was wrong in each: a browser that drops the write without an error
(20 loads, 20 reloads), a file that fails later than 60 s after every load (one reload a minute without end), a reload
that never happens (empty page for good), and a reload while offline. These were faults in the code, and the tests were
bent to nothing: the design changed (a count beside the time, a read-back, a 10 s fallback, an offline check).

## [Senior Test Engineer] Second round

Commit `T-01: fix, four ways the reload could go wrong that an independent reader found`, with a test for each: 60 loads
a minute apart end on the error page after 3 reloads, 20 loads with dropped writes give 0 reloads, 12 marks that cannot
be understood give no reload, the limits one below and at the highest count, the fallback one millisecond before and at
10 s, the timer after unmount, offline. 19 of 19 planted faults caught.

## [QA Architect] Third review

A second reader re-read the fix: nothing that blocks. Two low points were taken (a waiting timer that outlived a reset
or a second error, an empty page while the reload starts), commit `T-01: fix, the page loader shows while the reload
starts, and the waiting timer is cleared on a reset or a second error`. A third reader read that commit: nothing that
blocks.

## Final verdict: approved

- 59 tests in the three files pass; the whole frontend suite: 1,756 tests in 123 files on the deployed branch.
- 20 of 20 planted faults caught (`breaks35d.json` in the session's scratch folder).
- Coverage: `moduleLoadReload.ts` 100 % of statements, branches, functions and lines. `ErrorBoundary.tsx` 92 %; the three
  lines without a test (the `resetKeys` length check) are older than this ticket.
- Good path and bad path: 9 tests where a reload must happen or the page must work, 29 where it must not.
- Walked in headless Chrome against the production build and then against the live site, with the start page's code
  file failing never, on the first load only, and always, with and without blocked storage.

## Accepted, not changed

| Point | Why |
|---|---|
| Storage that is lost on every reload gives unlimited reloads | No known browser does this; found by the second reader |
| A clock that jumps 60 s or more lets two reloads come closer than 60 s | The count of 3 per tab still holds |
| Removing one of the two `clearTimeout` calls alone leaves the tests green | Each covers the other's case; both stay |
| When a second error is caught while the first reload waits and the reload stalls, only the second error is reported | Rare, and the visitor sees the error page either way |
| Not measured: whether Sentry's own handler reports the failed import before the reload | The walk blocks requests to Sentry; watch the issue list |

## Commits

`dfe7a6f` T-01: reload the page once when a code file fails to load, then the test commit, `36e334c` (four fixes),
`7acaf8f` (loader and timer).
