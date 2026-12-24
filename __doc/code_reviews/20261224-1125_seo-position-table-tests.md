# Test review: scripts/seo/positions.py (sprint 23, T-04)

Scope: only `scripts/seo/positions.py`, which turns the saved DataForSEO answers into the position table. It makes no
network call and costs nothing. Commands: `python3 -W error scripts/seo/test_positions.py` and
`python3 scripts/seo/coverage_dfs.py positions` (line coverage with the standard library, branch coverage not measured).

## [QA Architect] Report V1
- Tests before: 0, coverage 0 %.
- What must be guarded: only organic results count as a position (an AI overview that names us is not a ranking), the
  best of several own results is taken, `www.lanbilder.se` counts as us but `notlanbilder.se` does not, a term without
  volume or without results must not crash the run, the table order must be the same every run.

## [Senior Test Engineer] V1
- 14 tests in `scripts/seo/test_positions.py`, with small hand-made answers in a temporary folder.
- The look-alike test matters because a plain "ends with lanbilder.se" check would count another site as ours and show
  a position we do not have.

## [QA Architect] Report V2
- Run: 14 pass, 0 warnings. Line coverage 56 of 57 (98.2 %), the missed line is the entry call, which the command-line
  test runs in a child process.
- False-positive check, the script broken on purpose in five places: look-alike domains accepted, non-organic items
  counted, table sorted by term only, results not ordered by rank, null volume kept as null. All five were caught.
- Looked for and not found: a path without a test (all 57 lines run), a crash on missing fields (covered by the empty
  answer and the item without rank), a test that passes whatever the code does (the five breaks say no).
- Path ratio: 7 good path, 7 bad path.
- One improvement asked for: a broken JSON file must stop the run and not be skipped silently. It was already written
  as `test_broken_json_file_is_reported_not_hidden`, so there is no second change.

## [QA Architect] Final verdict: approved
14 tests pass, 98.2 % of lines by the tool and every line by some test.

## Commits
1. `T-04: Google results and the position table`
