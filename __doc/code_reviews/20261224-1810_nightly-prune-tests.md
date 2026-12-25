# Test review: the nightly clean-up of database copies (Sprint 27 T-01)

Scope: the one clean-up line in `deploy/nightly.sh` and its new test `backend/nightlyPrune.test.ts`.
Commands: `npm test` in `backend/` (42 of 42 files pass), `npm run typecheck`, `sh -n deploy/nightly.sh`.
Coverage: not measured, there is no coverage tool for a shell line. Judged by paths instead, see the table.

## [QA Architect] Review 1
The first version of the change deleted every file matching `gallery-*.sqlite` beyond the 30 newest.
The test passed, but a look at the real folder on the VM showed a hand-made copy,
`gallery-pre-louie-owner-2026112810571.sqlite`, that matches that pattern. The old script would have renamed it,
the new one would have deleted it within three nights. The test had no case for a hand-made copy with the
`gallery-` prefix, so it could not see this. Finding: the pattern is too wide, and the test lacks the case.

## [Senior Test Engineer] Change 1
The pattern now accepts only `gallery-YYYYMMDD-HHMM.sqlite` (eight digits, a dash, four digits). The test got
the hand-made copy, a date one digit short, a time one digit short, a `-wal` file and a name with a space, all of
which must stay. The test finds the line by its start (`ls -1t `) and fails if there is not exactly one.

## [QA Architect] Review 2
Looked for: the boundary of 30 on both sides, order by age and not by name, a missing or empty folder, and
whether a broken line makes the test fail. Six deliberate faults were put into the line, one at a time, and the
script was restored after each: keep 31, keep 29, sort by name, do not delete, the wide pattern, a loose time
pattern. All six made the test fail. Nothing more found.

| Path | Kind | Covered by |
|---|---|---|
| 33 copies, the 3 oldest go | good | case 1 |
| 31 copies, one goes | good, boundary | case 2 |
| 30 copies, none goes | good, boundary | case 3 |
| age decides, not the name | good | case 4 |
| other files in the folder stay (8 kinds) | bad | case 5 |
| no nightly copy in the folder, exit 0 | bad | case 6 |
| the folder is missing, exit 0 | bad | case 7 |
| nothing is renamed to `.pruned-` any more | bad | last assertion |

Four good paths and four bad paths.

## Verdict
Approved after two reviews. Not tested: the whole script from start to end (it needs the generator and the live
database); only its clean-up line runs in the test. The first real run is the night of 2026-12-25, checked that morning.

## Commits
One: the ticket commit `T-01: the nightly job deletes old database copies` holds the script, the test and this report.
