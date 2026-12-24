# Code review, sprint 23 closing: the two SEO scripts

Scope: the code sprint 23 added, `scripts/seo/dfs.py` (buys search data from DataForSEO under a budget of 5.00 USD) and
`scripts/seo/positions.py` (builds the position table from the saved answers), with their tests. Nothing else changed in
code. Rules: `PROJECT_RULES.md`, generated in this review from `CLAUDE.md`, which stays the source of truth.

## How it was run

Nine review agents, at most two at a time, all read-only: two mapped structure and calls (one per file), four reviewed
functions (the table row, the table build and command line, the paid-call command handler, the spend file and login
helpers), two re-reviewed each file after the fixes, and one of those was restarted after it stalled on a permission
prompt. Deviations from the skill's full routine, chosen for the size of the code (240 lines at the start): tracing was
done per file and not per function, small helpers were reviewed together with the function that uses them, and the
last round of fixes in `positions.py` was verified by tests and by rebuilding the real table, not by a third agent.

## Summary of the changes

- `dfs.py`: every paid call now goes through one function, `buy()`. It holds a lock on the spend file, checks the login
  and the budget, creates the answer file with a "pending" note before paying, logs the cost before saving, and keeps
  the note when anything fails, so a rerun cannot pay a second time. Money is summed in whole 0.0001 USD. Redirects are
  refused. Collecting results no longer writes spend lines, since it is not a charge.
- `positions.py`: only real ranks count, fields of any wrong type are skipped, a table cell cannot contain a tab or line
  break, the output cannot overwrite an input under any name, expected faults give a message.
- Tests: 49 for `dfs.py` (line coverage 201 of 204, the three others run in a child process), 28 for `positions.py`
  (84 of 85). The network is blocked for the whole test run of `dfs.py`.
- Python cache files that had been committed are no longer tracked, and `__pycache__/` is ignored.

## Ledger (verdict per goal after the fixes: bugs, side effects, functionality, leakage, robustness)

| Function | Bugs | Side effects | Functionality | Leakage | Robustness |
|---|---|---|---|---|---|
| dfs `auth`, `call`, `NoRedirect` | pass | pass | pass | pass (redirects refused, messages name fields only) | pass |
| dfs `spent`, `units`, `log`, `append` | pass | pass | pass | pass | pass (an unreadable line stops the run) |
| dfs `guard`, `reserve`, `save`, `cost_of`, `buy` | pass | pass | pass | pass | pass by test, second pass found six gaps, all fixed |
| dfs `main`, `run`, `balance`, `tasks_of` | pass | pass | pass | pass | pass |
| positions `same_site`, `row`, `cell`, `number`, `dicts` | pass | pass | pass | pass | pass |
| positions `results`, `volumes`, `build`, `raw_files`, `main` | pass | pass | pass | pass | pass by test, not re-reviewed by an agent after the last fixes |

## Findings

| Issue | Severity | Description | Fix | Status |
|---|---|---|---|---|
| Second payment after a failed save | High | The answer file was written after paying; if that failed, a rerun paid again | Answer file reserved before the call, with a pending note | Fixed |
| No record of a call that failed | High | A network fault after the server charged left no trace | The estimate is logged as UNCONFIRMED and the note blocks a rerun, for any kind of fault | Fixed |
| Odd answer lost the cost | High | A cost that was text, or an answer of another shape, stopped the run before the spend line | `cost_of` falls back to the estimate; the cost is logged before saving | Fixed |
| Spend file without final newline | High | The next cost was glued to the last line and not counted | A newline is added first | Fixed |
| Forged spend line | High | A tab or line break in the text could write an extra line, even a negative one | The text is flattened to one cell | Fixed |
| `nan` in the spend file | High | The budget check passed with any estimate | Only finite amounts are accepted | Fixed |
| Hard link as output | High | `positions.py` could empty the volume file through a hard link | `os.path.samefile` against every input | Fixed |
| Table row split | High | A tab or line break in a term broke the table | `cell()` | Fixed |
| Redirect carries the login | Medium | urllib resends the login header to a redirect target | Redirects refused | Fixed |
| Two runs at once | Medium | Both could pass the budget check | Lock on the spend file from check to log | Fixed, not run with two processes |
| Rank missing or of wrong type | Medium | An item without rank was reported as our position | Only whole-number ranks count | Fixed |
| Wrongly typed fields | Medium | Several inputs raised exceptions | Type checks in one place (`dicts`, `number`) | Fixed |
| Output overwrote an input | Medium | OUT equal to an input was accepted | Refused | Fixed |
| Missing folder gave an empty table | Medium | Exit code 0 with a header only | Stops with a message | Fixed |
| Login checked after the reservation | Medium | A missing login left a pending file although nothing was paid | Login checked first | Fixed |
| Spend file not writable | Medium | The cost was lost | The line to add by hand is printed | Fixed |
| Duplicate term | Medium | Two rows, later: the emptier answer won | One row, the answer with most results | Fixed |
| Collect step logged spend | Medium | The settled price was counted on top of the order | Shown, not logged | Fixed |
| Float sums at the limit | Low | 50 times 0.1 was 4.999..., one more call passed | Whole units of 0.0001 USD | Fixed |
| Estimate ignored the depth | Low | A deeper order was under-estimated | Estimate follows the depth | Fixed |
| Task id as file name | Low | An id with `../` or a line break | `fullmatch` on letters, digits, hyphen | Fixed |
| Empty term list, list without header | Low | An empty order was sent; the first term was dropped | Refused; header skipped only when it is one | Fixed |
| Stack traces for expected faults | Low | Missing file, broken JSON, bad setting | Messages | Fixed |
| Encoding, BOM, folder names with brackets | Low | Locale-dependent reads, a BOM blocked the spend file, a pattern in a folder name | `utf-8`, `utf-8-sig`, `glob.escape` | Fixed |
| Tests reached the network | Medium | Found while fixing: when the opener changed, two old tests sent real requests with a dummy login (no cost, the balance stayed 50.02 USD) | The opener is blocked for the whole test module, with a test that proves it | Fixed |

## Reflection

The first version was written fast for one afternoon's use and worked for the two calls that were made. The review shows
how thin that was for code that spends money: the common path was right, and nearly every failure path either lost a
cost or allowed a second payment. Routing all paid calls through one function made each rule testable in one place.
What remains untested is the real service itself, on purpose, and the lock with two real processes.
