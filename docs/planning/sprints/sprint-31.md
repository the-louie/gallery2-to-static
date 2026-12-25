# Sprint 31: one spend log, the old search scripts leave this repo

**Status:** done (closed 2026-12-25; opened 2026-12-25)
**Current ticket:** none
**Last completed:** T-01 (`done`, commit `9fdbd8f`)
**Budget:** 0.5h estimated (band 20–40h; smaller because every other open row waits for a date, the operator or another session)

## Goal
The search scripts and the spend log exist in one place only, the seo session's folder, so money spent can never be counted in two files.

## Demo
`git ls-files scripts/seo docs/seo/dataforseo-spend.tsv` prints nothing; `docs/seo/README.md` says where they are; the copies in `/code/seo/lanbilder.se/` are byte for byte what was removed.

## Approval
The operator, typed in this session's window 2026-12-25: "remove the old copies of the search scripts". The question on the board (number 182): "the search scripts and their spend log now live in the seo session's folder (/code/seo/lanbilder.se/, copied byte for byte, seo confirmed 2026-12-25). May I take the old copies out of the lanbilder repo (scripts/seo/, 5 files, and docs/seo/dataforseo-spend.tsv), so that only one spend log exists? They stay in the git history. Options: yes remove / keep both."

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Take the old search scripts and the spend log out of the repo | 0.5 | none | SEO-26 | done | Compare each file with its copy in `/code/seo/lanbilder.se/` first (`cmp`), and see that the copies are committed there. `git rm` the five files of `scripts/seo/` and `docs/seo/dataforseo-spend.tsv`; remove the ignored `scripts/seo/__pycache__/`; write `docs/seo/README.md`; the baseline files stay. Done when: nothing living in the repo names them as runnable, the seo session is told. Landed in `9fdbd8f`; all six files were equal to their copies, the seo folder was clean. |

## Scope changes

## Retro
Closed 2026-12-25, the day it opened.

- Shipped: the five script files and the spend log are out of the repo (T-01, `9fdbd8f`); `docs/seo/README.md` points to `/code/seo/lanbilder.se/`.
- qa: no code changed that is built, tested or deployed: five standalone Python files and one log were removed, nothing in the repo used them (`git grep` before the removal found only the backlog row). No test review for the same reason.
- Backlog: 9 open rows before, 8 after. All wait: hosting's confirmation and the deploy of titles, thumbnails and picture texts on 2026-12-28; structured data on 2027-01-02; hosting's nightly copy after 2026-12-27; the safety copies after 2026-12-31 (question board number 121).
- lessons: none.
