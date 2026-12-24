# Sprint 23: SEO-10, where lanbilder.se stands on Google and what to change

**Status:** done (closed 2026-12-24; opened 2026-12-24, operator: "add to backlog … seo analysis as a first step"; PM relayed 2026-12-24: "ensure that lanbilder picks up the backlog and starts the sprint-superloop now")
**Current ticket:** none
**Last completed:** T-05 (`done`: report and seven proposed rows)
**Budget:** 8h estimated. Below the band on purpose: SEO-10 is the only row that waits for nobody, and no work is invented to fill a sprint.

## Goal
Know where lanbilder.se stands on Google in Sweden for the operator's terms, the 10 most searched LAN parties with albums and this session's suggestions, and turn the findings into proposed backlog rows.

## Demo
The operator opens one report on the share: a table term / searches a month / our position / our page / who is above, and a short list of proposed changes in order of expected gain. Spend so far and what is left of the 5 USD is on the first lines.

## Rules
- Money: 5.00 USD in total until 2027-01-31 (operator 2026-12-24). Every paid call is one line in `docs/seo/dataforseo-spend.tsv` (cost and what); `scripts/seo/dfs.py` refuses a call that would pass the limit. No paid call is made twice.
- The DataForSEO login stays in its file (pointer in the access index); it is never printed, copied or committed.
- Commits: The louie <github@louie.se>, no Claude lines; the operator pushes. Nothing is deployed in this sprint.
- Raw answers (large) stay outside the repo in `/code/lanbilder2/seo-raw/`.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---|---|---|---|---|
| T-01 | Access and price list | 0.5 | – | SEO-10a | done | Done 2026-12-24 before the sprint was opened (the row was started straight from the operator's message; the sprint was opened after PM's reminder). meshcore answered: Google results on the standard queue, location 2752, language sv; balance read free from `/appendix/user_data` (50.86 USD). Prices as billed: search volume 0.09 USD for one call of 111 terms; Google results depth 100 0.0066 USD a term. |
| T-02 | The term list | 1 | – | SEO-10b | done | Done 2026-12-24 before the sprint was opened. `docs/seo/terms-20261224.tsv`: 111 terms, each tied to its page (operator's four, variants for the 46 LAN parties with albums, suggestions). |
| T-03 | Search volumes (paid) | 0.5 | T-01, T-02 | SEO-10c | done | Done 2026-12-24 before the sprint was opened. One call, 0.09 USD, `docs/seo/volume-20261224.json`: 73 terms have volume. Most searched LAN parties with albums: DreamHack 6,600, Glitched 6,600, GameSphere 90, HEFFA 70, QH-lan 30; the rest tie at 10 or have none, so all with volume go on to T-04. |
| T-04 | Google results (paid) and the position table | 2 | T-03 | SEO-10d | done | Landed in `T-04: Google results and the position table`. Table: `docs/seo/positions-20261224.tsv`, 77 terms; lanbilder.se is among the first 100 results for 10 of them (1st for "lanbilder" and "heavenhack", 10th for "lan bilder", 43rd to 93rd for seven more). Built by `scripts/seo/positions.py` (14 tests, report `__doc/code_reviews/20261224-1125_seo-position-table-tests.md`). Part of SEO-10, whose row closes in the done log with T-05. All 77 collected 11:16; the balance was 50.02 USD before and after collecting, so the cost field in each answer is the settled price (0.4788 for the 77), not a second charge; spend file corrected, total 0.5688 USD. Earlier note: waited for DataForSEO's standard queue (ordered 10:46, still "Task In Queue" at 10:58; can take up to 2 hours; the collect step is tried again at each wakeup). 11:12: 6 of 77 collected; each answer carries a cost field (0.0036 to 0.0048), counted in the spend file to be safe: 0.6246 in total. Not verified whether that is a second charge or the settled price of the order; the next collect compares the balance before and after. Ordered 2026-12-24: 77 terms, first 100 results from Sweden, 0.5082 USD (running sum 0.5982). Left: collect (free), build the table term / volume / our position / our page / top 3, `docs/seo/positions-20261224.tsv`. Acceptance: all 77 collected or the missing ones named; the table exists; spend file sums to the same as the account's cost fields. |
| T-05 | The report and proposed rows | 2.5 | T-04 | SEO-10e | done | Landed in `T-05: the report and proposed rows`: report on the share, rows SEO-11 to SEO-17 in `TODO.md`, SEO-10 in `TODO-done.md`. Nothing goes live from this ticket (a report). 4.43 USD left; proposal: 0.48 for the re-measure (SEO-17), the rest unused. | Report on the share (`/srv/share/hosting/lanbilder2/seo-analysis-2026-12-24.md`) with Search Console's state (2026-12-15: 5 of 33 sampled pages indexed, 20 impressions in 12 days), findings, and proposed changes as new rows in `TODO.md`, in order of expected gain. Acceptance: report exists, rows are in the backlog, the operator has the short version, what is left of the 5 USD is stated with a proposal for its use. |
| T-06 | Tests for the script | 1.5 | – | SEO-10 | done | Landed in the two `T-06: test` commits of 2026-12-24: 25 tests pass, line coverage 117/118, four faults in the script fixed (double payment, cost lost on an odd answer, unclear errors, one network fault stopping the collect); report `__doc/code_reviews/20261224-1110_dataforseo-script-tests.md`. No backlog row of its own (part of SEO-10, closed with T-05). `qa-testquality` on `scripts/seo/dfs.py` (new code): budget guard, spend log, login handling, failure paths, with the network call replaced so no test can spend money. Acceptance: tests run green, coverage of the script at least 90 %, findings fixed. The closing `qa` of the sprint reviews the script itself. |

## Scope changes
- 2026-12-24: the super-loop rules changed (PM, operator-approved, `/srv/share/pm/superloop-skills-20261224.md`). From T-06 on: `qa-testquality` per code ticket, `qa-secrets` before every commit, `qa` once before the retro. T-06 changed from a review to tests (1.5 h, no longer depends on T-04); a blocked ticket is set `blocked` and the next one taken. Budget now 8 h.

## Retro

Closed 2026-12-24.

**Shipped (6 of 6 tickets):** access and prices (T-01), the list of 111 terms (T-02), search volumes (T-03), Google's first 100 results for 77 terms and the position table (T-04), the report with seven proposed rows SEO-11 to SEO-17 (T-05), tests for the script (T-06). Closing `qa`: 9 review agents, 25 findings in the two scripts, all fixed (`460b0e2`, report `__doc/code_reviews/20261224-1215_sprint-23-seo-scripts.md`); 77 tests.

**Not shipped:** nothing. Nothing went live: the sprint's result is a report and two helper scripts that run by hand.

**Money:** 0.5688 USD of 5.00 (two paid calls). Balance read after the last free call: 50.02 USD.

**Estimates:** 8 h estimated, about 3.5 h of work, of which the closing review and its fixes were more than a third. T-01 to T-03 were done before the sprint was opened and recorded after the fact.

**Backlog:** 4 open rows before (SEO-10 and three OPS rows that wait), 10 after (seven SEO rows found by the analysis, three OPS rows). The growth is discovered work, which was the sprint's goal.

**What went wrong:**
- The work was started straight from the operator's message, before a sprint existed. PM relayed the operator: "work should not be taken and worked on outside a sprint-superloop". The rule is now in the global instructions (PM); no second rule is added here.
- The first version of the paid-call script was written for the two calls of the afternoon and tested only on its common path. The closing review found that nearly every failure path either lost a cost or allowed a second payment.
- While fixing, a test file failed to save and the old tests ran against the new code: two requests went to the real service with a dummy login (no cost).
- A review agent stalled on a permission prompt (a wildcard delete after a folder change); PM noticed it.

Lesson: tests of code that calls a paid service block the network for the whole test module, not per test → `scripts/seo/test_dfs.py` (`block_network`, with a test that proves it), commit `460b0e2`.
Lesson: a script that spends money sends every paid call through one function that reserves the answer file before paying and logs the cost before saving → `PROJECT_RULES.md` (Python helper scripts) and the tests of `buy()`, commit `460b0e2`; sent to PM for the other sessions that use the same account.
Lesson: review agents get the shell rule in their prompt (no `cd`, no `rm`, a new folder per case, absolute paths) → proposed to PM for the shared `qa` skill, which only PM or the operator changes.

**Evaluation:** every ticket closed; the backlog grew by discovered work only; nothing landed that no ticket asked for except the cache-file clean-up (a fault of this sprint's own commits); 8 h is under the 20 to 40 band because no other row was workable; the next sprint's rows were written today from live checks.

## Demo notes
Report: `/srv/share/hosting/lanbilder2/seo-analysis-2026-12-24.md`. Table: `docs/seo/positions-20261224.tsv`. Rebuild it: `python3 scripts/seo/positions.py docs/seo/volume-20261224.json /code/lanbilder2/seo-raw/serp-20261224 <out.tsv>`.
