# Sprint 35 — a code file that fails to load makes the page reload once by itself
**Status:** done (closed 2026-12-28)
**Current ticket:** —
**Last completed:** T-01 (`done` — commit `7acaf8f`, live 2026-12-28 14:00:15)
**Budget:** 3h estimated (below the band: no other row is free; operator 2026-12-24)

## Goal
The one improvement that the review of Sentry's 8 issues gave is built and tested on master, ready to go live when the operator has answered question 413.

## Demo
In the built app, a route whose code file is blocked once loads after one automatic reload; blocked twice, the message "Something went wrong" shows as today.

## Source
PM's message of 2026-12-28 with the operator's words on question 366 ("create backlog items to check the errors"); `docs/incidents/2026-12-28-sentry-issues-14-days.md`.

## Rules
The deploy needs the operator's yes (question 413, backlog row ERR-03). Closing or archiving issues in Sentry needs the operator's word (question 412, row ERR-02).

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Reload the page by itself when a code file fails to load | 3 | — | ERR-01, ERR-03 | done | Live 2026-12-28 14:00:15 from `seo-19-grid-alt` head `8e4eddc` (master `7acaf8f` merged). Approval: operator through PM, question 413: "413: B". Checked from outside: new code file `index-D5wzsh9P.js` 200, start, album, about pages 200, missing page 404, sitemap 1,395, `/hazard/` title unchanged, 22 pictures in the sample album page; headless Chrome on the live site: file fails on the first load only = one reload and the page works; fails always = one reload, then the error page; storage blocked = no reload, error page; 0 console errors at 1440 and 390 px. Before the deploy: three independent readers (the first found four faults, all fixed), 20 of 20 planted faults caught, test report `__doc/code_reviews/*_reload-on-failed-code-file-tests.md`. Way back: on lanbilder2 in `/mnt/storage/lanbilder-app/frontend`: `mv dist dist.bad; mv dist.prev-20261228-140015 dist` (under 1 minute, nothing is lost: static files only). Limit: any answer of 500 or above, or a failing start or album page, until 14:31. The safety copy's removal is row OPS-09. At most 3 automatic reloads per tab, not 1 as the row said. Watch 14:00:15 to 14:31: 883 requests, 0 answers of 500 or above, uptime check green, 0 unresolved issues in Sentry; 1 answer of 404 for a code file, a crawler asking for a file of the build that left on 2026-12-28 09:58, not this deploy. It stays. Landed in `7acaf8f` (master), closing review `__doc/code_reviews/20261228-1403_sprint-35-closing-review.md`. |

## Row texts as pulled from TODO.md

- **ERR-01: when a code file fails to load, reload the page once before showing the error page.**  Why: Sentry has 4 events in 14 days where a page's code file or style sheet did not arrive although the server answered 200 (`docs/incidents/2026-12-28-sentry-issues-14-days.md`); the visitor then gets the whole-page "Something went wrong" and must press the button. What: in `frontend/src/components/ErrorBoundary/ErrorBoundary.tsx`, when `isModuleLoadError(error)` (`utils/moduleLoadError.ts`) is true, call `window.location.reload()` once; a mark in `sessionStorage` with the time stops a second reload within 60 s, and then the error page shows as today. The error is reported to Sentry only when the reload did not help. Done when: tests show one reload, no reload loop, the error page on the second failure, and when `sessionStorage` throws; all frontend gates green. Est 3 h. Source: PM 2026-12-28, operator's words on question 366.

## Scope changes

- 2026-12-28: the deploy came into T-01 (was row ERR-03, waiting for question 413). The operator answered "413: B" through PM while the ticket was open: today, as its own deploy.
- 2026-12-28: tidying Sentry's issue list (row ERR-02) was done beside the sprint on the operator's answer "412: A"; no code, 0.5 h.

## Retro

Closed 2026-12-28. Closing review: `__doc/code_reviews/20261228-1403_sprint-35-closing-review.md` (three independent readers during the ticket; 11 findings: 6 fixed before the deploy, 5 accepted with the reason). Test report: `__doc/code_reviews/20261228-1402_reload-on-failed-code-file-tests.md`.

Shipped:
- T-01: when a page's code file or style sheet fails to load, the page reloads by itself (at most 3 times per tab, not within 60 s, never with blocked storage or offline; the error page after 10 s if the reload does not happen). Live since 14:00:15, checked from outside and in a real browser on the live site, watched 30 minutes. It stays.
- Beside the sprint: the review of Sentry's 8 issues (`docs/incidents/2026-12-28-sentry-issues-14-days.md`: no open fault in the site) and the tidying of Sentry's list (3 resolved, 5 archived, 0 unresolved).

Not shipped: nothing.

Estimates: 3 h planned for the build; the build with three review rounds and the deploy took about that.

What changed in the backlog: ERR-01, ERR-02 and ERR-03 opened and closed today (done log); new row OPS-09 (the safety copy of this deploy); SEO-14 names the new head `e7706ad` of the 2 January branch, which holds the fix.

Commits: T-01 has a start commit, the title commit, one test commit, two fix commits and the live commit; the close is in this commit.

Lessons:
- Lesson: a production build made in a git worktree had the default title "Gallery" and no Sentry settings, because the git-ignored `.env.production.local` exists only in the working clone. The how-to's title check caught it before the copy to the server. → the deploy how-to, step 1 (vault commit `fe4a82c`).
- Lesson: my planted-fault command ended in a pipe, so its exit code was always 0 and the tool said "0 of 12 caught" although the tests were fine. → the shared skill `qa-testquality`, under "Execution" (PM added it on 2026-12-28).
- Repeatable: the reader who "tries to break the promise" found four real faults in the first design before the deploy; the rule in `sprint-loop` worked as written. No new rule.

Old lessons checked (Sprint 34): the trial count with an expected value for both sides was used here (the walk names what must reload and what must not); times came from `date`.
