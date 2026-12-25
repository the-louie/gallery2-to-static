# Sprint 31: one spend log, the old search scripts leave this repo

**Status:** in progress (opened 2026-12-25)
**Current ticket:** T-01 (`in-progress`, take the old search scripts and the spend log out of the repo)
**Last completed:** none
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
| T-01 | Take the old search scripts and the spend log out of the repo | 0.5 | none | SEO-26 | in-progress | Compare each file with its copy in `/code/seo/lanbilder.se/` first (`cmp`), and see that the copies are committed there. `git rm` the five files of `scripts/seo/` and `docs/seo/dataforseo-spend.tsv`; remove the ignored `scripts/seo/__pycache__/`; write `docs/seo/README.md`; the baseline files stay. Done when: nothing living in the repo names them as runnable, the seo session is told. |

## Scope changes

## Retro
