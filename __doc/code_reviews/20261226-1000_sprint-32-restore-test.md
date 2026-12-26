# Closing review of Sprint 32: the restore test for nightly database copies

Scope: `backend/restoreTest.ts`, the only code the sprint added (its tests are in `backend/restoreTest.test.ts`). The two
merges of the sprint brought no new code. Nothing else calls the script (`git grep restoreTest`: only the two files).
Rules: `PROJECT_RULES.md` as it is.

Three reviewers, each a new agent on the opus model, read and ran the code on databases of their own; none edited the
repository. Two reviewed the first version (the reading functions, and the decision and command-line part), one reviewed
the file again after the fixes. Three functions per reviewer, not one: the file has six small functions that only call
each other.

## Ledger

| Function | Bugs | Side effects | Does what it says | Leakage | Robustness |
|---|---|---|---|---|---|
| `copyTime` | pass (540,000 stamps tried) | pass, pure | pass | pass | pass |
| `newestCopy` | pass after fix 4 | pass, reads only | pass | pass | pass after fixes 4 and 10 |
| `readCopy` | pass after fix 7 | pass, no helper file, handles closed (22 before and after 200 calls) | pass | pass, no row contents | pass after fixes 7 and 11 |
| `checkCopies` | pass after fixes 1 to 3 | pass | pass, order stated in the header | pass | pass, never throws |
| `wholeNumber`, `run`, command line | pass after fix 6 | pass | pass | pass | pass, 17 odd argument lists gave a code |

## Findings

| # | Issue | Severity | Description | Fix | Status |
|---|---|---|---|---|---|
| 1 | A copy stamped in the future passed as fresh | Medium | One wrong stamp would stay "the newest" and hide a stopped nightly job until that day | More than 1 hour ahead of the clock is exit 1, "FUTURE STAMP"; a clock value that is no number fails too. Why: the alarm exists to notice a stopped job | fixed |
| 2 | An old copy with another count was reported as a count error | Medium | The alarm said 1 where 3 was the news | Old is reported before a count difference and names the count. Why: a copy from last week rarely holds today's number | fixed |
| 3 | The age limit used the rounded age | Low | Up to 3 minutes loose | The exact age is compared, the rounded one is printed | fixed |
| 4 | A folder or a named pipe with a copy's name was chosen | Low | A folder gave "damaged", a pipe hung the test | Only regular files and links to them are copies | fixed |
| 5 | A message could span several lines | Low | An alarm that keeps the first line lost the detail | Every message is one line, control characters included; the usage text too | fixed |
| 6 | Options given twice, and `-h`, were guessed at | Low | The last value won silently; `-h` was read as a folder | Both are exit 64 | fixed |
| 7 | A copy cut inside its last page passed | Medium | Found while writing a test for finding 5: SQLite's integrity check called a file without its last 100 bytes "ok", because the missing bytes read as zeros | The file's length must equal page count times page size. The third reviewer tried sound copies of every kind (checkpointed WAL, `VACUUM INTO`, auto-vacuum, page sizes 512 to 65536, empty) and 3,178 cuts: no sound copy failed, no cut copy passed | fixed |
| 8 | The problem count read as exact | Low | SQLite stops at 100 and one row can hold several lines | "at least" | fixed |
| 9 | The header said code 2 is "holds no copy" | Low | An unreadable folder also gives 2 | Header: "holds no copy, or cannot be read" | fixed |
| 10 | A folder that can be listed but not looked into said "no copy" | Low | Every `stat` failed and was passed over | Only a missing or looping link is passed over, other errors go to the caller: "the folder cannot be read" | fixed |
| 11 | An error text from SQLite could be thousands of characters | Low | A damaged schema gave 6,113 | Cut at 120, as the integrity text is | fixed |
| 12 | The comment gave the wrong reason for the 1 hour of slack | Low | The repeated autumn hour never puts a stamp ahead | The reason is now clock differences between machines | fixed |
| 13 | Odd numbers in messages | Low | "26 h old (limit 26 h)" one minute past the limit, "-1 h old" inside the slack | Left: the code is right, the line is for a person who sees the limit beside it | accepted |
| 14 | A full-length copy with zeroed bytes, or a main file copied without its WAL, passes | Low | Neither the integrity check nor the length sees changed content | Left, and written into the backlog row for the real run: always give `--items`, which is what reveals a copy that lacks the newest rows | accepted, noted in OPS-02 |

## After the fixes

Tests pass (102 assertions); coverage of the script: lines 100 %, branches 96.25 %, functions 100 %; type check 0 errors;
43 of 43 backend test files pass. 17 deliberate faults against the fixes, each made in a copy of the repository: 17 caught.
On the copy of 2026-12-24 04:15: "OK … integrity ok, 58909 items as expected", exit 0.

No question is left for the operator from this review.
