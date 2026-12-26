# Test review: restore test for the nightly database copy

Scope: `backend/restoreTest.ts` and `backend/restoreTest.test.ts` (Sprint 32 T-05), nothing else.

Commands, all run on 2026-12-25:

- Tests: `node --no-warnings=ExperimentalWarning backend/restoreTest.test.ts`
- Coverage: `node --no-warnings=ExperimentalWarning --experimental-test-coverage --test restoreTest.test.ts` (in `backend/`)
- Deliberate faults: `/code/Mesh-Health/planning/tools/break-check.py`, each fault made in a copy of the repository

## [QA Architect] Review 1

All tests passed. Coverage of `restoreTest.ts`: lines 98.68 %, branches 93.85 %, functions 100 %. Lines 75 and 76 were
never run: the branch where the file opens but the integrity check lists problems. Every damaged file in the tests failed
earlier, when it was opened, so the check that gives the script its name was not tested at all.

20 deliberate faults, 17 caught, 3 missed:

| Fault | Result |
|---|---|
| Integrity result compared with a word that never comes | missed |
| Month dropped from the date round trip | missed |
| Hour dropped from the date round trip | missed |

## [Senior Test Engineer] Changes 1

- New test: a database whose index no longer matches its table. The file opens and the rows can be counted, only the
  integrity check sees the damage. This is the case a plain row count would call sound.
- The month and hour comparisons were removed from the code. They could never decide anything: month 13 changes the
  year, hour 24 changes the day, and both of those are compared. A condition that no input can reach only hides what the
  code depends on.

## [QA Architect] Review 2

Coverage: lines 100 %, branches 95.38 %. 12 new faults, 7 caught, 5 missed:

| Fault | Result | Judgement |
|---|---|---|
| "More than one line" dropped from the integrity condition | missed | redundant: a sound database answers with one line, "ok" |
| `--items 0` refused | missed | real gap: 0 is a valid count |
| An unknown option read as a folder name | missed | real gap: `--verbose` alone gave "no copy" and not "wrong arguments" |
| The problem line not cut at 120 characters | missed | accepted: SQLite's lines are short, no real input reaches the cut |
| The database not closed after reading | missed | accepted: not visible from outside on Linux, the process ends right after |

## [Senior Test Engineer] Changes 2

- The redundant length condition was removed from the code; a test with exactly one problem line was added.
- Tests added for `--items 0` on an empty database (passes, and `--items 1` fails), and for an unknown option alone.

## [QA Architect] Final verdict

Approved. Tests pass; the 3 faults that were real gaps are caught now. Coverage of `restoreTest.ts`: lines 100 %,
branches 95.24 %, functions 100 %. The two branches not run are the fallback text for a thrown value that is not an
`Error`, which Node's SQLite never throws. 74 assertions; bad paths (wrong names, dates that do not exist, missing,
empty, cut, overwritten and skewed files, wrong counts, old copies, wrong arguments) outnumber good paths.
Type check 0 errors, all 43 backend test files pass.

Run on a real copy (`/home/claude/lanbilder-db-copy`, the nightly copy of 2026-12-24 04:15): exit 3, "OLD … 42.5 h old
(limit 26 h); it is sound, 58909 items"; with `--max-age-hours 100 --items 58909`: exit 0. No file appeared beside the
copy (5 files in the folder before and after).

## Commits

One commit holds the script, its tests and this report (`T-05: a restore test for the nightly database copy`); nothing of
it was committed before the review, so the improvements have no commits of their own.
