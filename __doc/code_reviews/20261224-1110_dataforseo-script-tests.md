# Test review: scripts/seo/dfs.py (sprint 23, T-06)

Scope: only `scripts/seo/dfs.py`, the new script that buys search data from DataForSEO within a limit of 5 USD.
Commands used: `python3 -W error scripts/seo/test_dfs.py` (tests) and `python3 scripts/seo/coverage_dfs.py` (line coverage
with the standard library's `trace`, because `coverage.py` and `pytest` are not installed on this machine).
Branch coverage: not measured, the tool only counts lines. It is judged from the path list at the end.

## [QA Architect] Report V1

- Tests before: 0. Coverage before: 0 %.
- Reading the script for what a test must guard found four faults in the code itself:
  1. A paid call could be made twice: the answer file was simply overwritten.
  2. The cost was written to the spend file after the answer was read, so an odd answer (no `tasks`) lost the cost.
  3. A missing login file and a wrong command gave a Python trace, not a message.
  4. A network fault on one task stopped the whole collect step.
- Required tests: the spend sum, the budget limit exactly at 5.00, the double-payment stop, the login file in both
  formats and missing, each command with a faked API, and bad answers.

## [Senior Test Engineer] V1

- Fixed the four faults in the script (small, so in this ticket).
- 23 tests in `scripts/seo/test_dfs.py`. Every test swaps `dfs.call` for a fake, or `urlopen` for the two tests of
  `call` itself, and uses a temporary folder for the spend file and login file. No test can reach DataForSEO.
- Why the boundary test matters: 4.90 spent plus an estimate of 0.10 is exactly the limit and must pass, 0.11 must not.
  A limit that is off by one cent either blocks paid-for work or overspends.

## [QA Architect] Report V2

- Run: 23 tests pass, 0 warnings with `-W error`. Line coverage 117 of 118 (99.2 %); the one line is the program's
  entry call.
- False-positive check, done by breaking the script on purpose in five places, one at a time, and running the tests:
  budget limit raised (caught), double-payment stop removed (caught), cost of collecting not logged (caught), blank
  line in the spend file not skipped (caught), **a finished task with an empty result saved as collected (not
  caught)**. That last one is a real gap: such a task would never be asked for again.
- The entry call has no test.
- Path ratio: 11 good path, 12 bad path. Balanced.

## [Senior Test Engineer] V2

- Added `test_serp_get_does_not_save_a_finished_task_without_results` for the gap found by the broken-code check.
- Added `test_run_as_a_program_without_arguments`, which starts the script as a real program with an empty
  environment and checks the usage text and the exit code.

## [QA Architect] Final verdict: approved

- 25 tests, all pass, 0 warnings. 12 good path, 13 bad path.
- Line coverage 117 of 118 = 99.2 % by the tool. The line it reports as missed (the entry call) is run by the new
  command-line test in a child process, which the tool cannot see, so every line is executed by some test.
- Paths and their tests: spend file missing, filled, blank line, unreadable amount (4 tests); budget at the limit,
  over it, answer file exists (3); login file ready-made value, login and password, missing, empty setting, without
  login (5); request as GET and POST, HTTP error (2); usage (2); balance (1); volume normal, odd answer, already
  bought (3); order normal, over budget (2); collect finished, saved earlier, in queue, network fault, odd answer with
  cost, empty result, free run (3).
- Not tested, on purpose: a real call to DataForSEO (it costs money). The real calls of 2026-12-24 are the evidence
  for that part: balance read, one volume call, one order of 77 tasks.

## Commits

1. `T-06: test, first suite for the DataForSEO script (23 tests) and the faults the review found`
2. `T-06: test, empty-result and command-line cases from the second review`
