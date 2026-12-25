# Test review: the estimate is counted before a paid call (sprint 25, T-01)

Scope: `buy()` and the new `book()` in `scripts/seo/dfs.py`, and their tests in `scripts/seo/test_dfs.py`.
Commands: `python3 -W error scripts/seo/test_dfs.py` (tests), `python3 scripts/seo/coverage_dfs.py` (line coverage,
standard library tracer, so branches are not measured). The network is blocked for every test; no paid call was made.

## [QA Architect] First review
48 tests passed before the change, and none of them could see the fault: every test of a failed call raised an
`Exception`, and `buy()` catches exactly that. A `KeyboardInterrupt` is not an `Exception`, so no test described what
happens when the operator presses Ctrl-C during a call. Missing: the interrupt itself, the order (is the estimate in
the file while the call runs), the two-line form, and the bad path where the spend file cannot be written.

## [Senior Test Engineer] First round
Added: the interrupt test (with `KeyboardInterrupt` and `SystemExit`, each leaves the estimate and the pending note),
a test that reads the spend total from inside the fake call, a test of the two amounts (`0.1000`, then `-0.0100`), and
a test that an unwritable spend file stops the run before the call and removes the reservation, since a leftover
reservation would refuse the next run for a call nobody paid for.

## [QA Architect] Second review
Boundaries of the correction line were untested: a call that costs more than its estimate (a positive correction) and
a call that costs nothing (the correction equals the whole estimate). Both are added. Then each new behaviour was
undone in the code, one at a time, and the tests run: 6 of 6 faults were caught (no booking, the full cost logged
instead of the difference, the estimate logged a second time on a failed call, the reservation left behind, a zero
written instead of the estimate, no stop on an unwritable file).

## [QA Architect] Verdict
Approved. 55 tests, all pass with warnings as errors. Line coverage 209 of 212, 98.6 %; the three lines not run are
the real network opener and the `__main__` guard, as before this change. Of the 7 new tests, 3 are good path and 4 are
bad path. Not measured: two real processes at once on the file lock, and a real kill signal, both are covered only by
reasoning about the order of the writes.

Commits: the tests are in the ticket commit `T-01: Book the estimate before a paid call`.
