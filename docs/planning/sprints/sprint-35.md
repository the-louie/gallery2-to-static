# Sprint 35 — a code file that fails to load makes the page reload once by itself
**Status:** in progress (opened 2026-12-28)
**Current ticket:** T-01 (`in-progress` — reload once on a failed code-file load)
**Last completed:** —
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
| T-01 | Reload the page by itself when a code file fails to load | 3 | — | ERR-01, ERR-03 | in-progress | Live 2026-12-28 14:00:15 from `seo-19-grid-alt` head `8e4eddc` (master `7acaf8f` merged). Approval: operator through PM, question 413: "413: B". Checked from outside: new code file `index-D5wzsh9P.js` 200, start, album, about pages 200, missing page 404, sitemap 1,395, `/hazard/` title unchanged, 22 pictures in the sample album page; headless Chrome on the live site: file fails on the first load only = one reload and the page works; fails always = one reload, then the error page; storage blocked = no reload, error page; 0 console errors at 1440 and 390 px. Before the deploy: three independent readers (the first found four faults, all fixed), 20 of 20 planted faults caught, test report `__doc/code_reviews/*_reload-on-failed-code-file-tests.md`. Way back: on lanbilder2 in `/mnt/storage/lanbilder-app/frontend`: `mv dist dist.bad; mv dist.prev-20261228-140015 dist` (under 1 minute, nothing is lost: static files only). Limit: any answer of 500 or above, or a failing start or album page, until 14:31. The safety copy's removal is row OPS-09. At most 3 automatic reloads per tab, not 1 as the row said. |

## Row texts as pulled from TODO.md

- **ERR-01: when a code file fails to load, reload the page once before showing the error page.**  Why: Sentry has 4 events in 14 days where a page's code file or style sheet did not arrive although the server answered 200 (`docs/incidents/2026-12-28-sentry-issues-14-days.md`); the visitor then gets the whole-page "Something went wrong" and must press the button. What: in `frontend/src/components/ErrorBoundary/ErrorBoundary.tsx`, when `isModuleLoadError(error)` (`utils/moduleLoadError.ts`) is true, call `window.location.reload()` once; a mark in `sessionStorage` with the time stops a second reload within 60 s, and then the error page shows as today. The error is reported to Sentry only when the reload did not help. Done when: tests show one reload, no reload loop, the error page on the second failure, and when `sessionStorage` throws; all frontend gates green. Est 3 h. Source: PM 2026-12-28, operator's words on question 366.

## Scope changes

## Retro
