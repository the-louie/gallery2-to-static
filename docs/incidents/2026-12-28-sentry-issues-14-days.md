# Sentry: the 8 open issues of lanbilder, read on 2026-12-28

**Result: no fault is open in the site.** Three issues are one fault that was mended on 15 December. Four are
loads that failed on the visitor's or a crawler's side while the server answered correctly. One is a browser
extension's own error. One improvement follows: reload the page once when a code file fails to load (ERR-01).

Read through Sentry's API (issue list and every event of the last 14 days, 30 events), 2026-12-28 13:35. The
key: see the vault, `access/access-api-tokens.md`, "Sentry API token". No visitor data is kept here.

| Issue | Error | Events, 14 days | Last seen (UTC) | Verdict |
|---|---|---:|---|---|
| LANBILDER-3, -9, -F | `RangeError: Maximum call stack size exceeded` in the photo grid | 13 | 2026-12-15 08:50 | Mended: `2ddb964`, deployed 2026-12-15 10:03 local time (09:03 UTC). 0 events since. All 13 came from one visitor on one album in the 13 minutes before the deploy |
| LANBILDER-7 | `Failed to load index.json: 503 Service Unavailable` | 10 | 2026-12-21 05:47 | Noise, not from the site: `2026-12-28-sentry-503-index-json.md` |
| LANBILDER-8 | `Failed to fetch dynamically imported module` (the start page's code file) | 3 | 2026-12-28 01:07 | The request failed on the client's side. nginx answered 200 on 20 of 20 requests for that file (24 to 28 December); the 4 answers of 404 beside them are for `.map` files that developer tools ask for. The event of 28 December is the same second as a visit by Bing's crawler |
| LANBILDER-4 | `Unable to preload CSS` | 1 | 2026-12-14 16:14 | Same kind, the same second as one event of LANBILDER-E: one visitor whose connection broke |
| LANBILDER-E | `Unexpected error loading index.json` (`Load failed`, Safari's wording for a broken connection) | 2 | 2026-12-17 12:35 | The visitor's connection. 0 answers of 500 or above in nginx for 14 to 28 December |
| LANBILDER-D | `Invalid call to runtime.sendMessage(). Tab not found.` | 0 | 2026-11-28 | A browser extension's error, not our code |

## What a visitor sees

A code file or style sheet that fails to load ends in the whole-page message "Something went wrong" with a
button that reloads the page (`ErrorFallback.tsx`, `utils/moduleLoadError.ts`). The visitor must press it.
ERR-01 lets the page do that once by itself.

## Not checked

Which browser sent each event: the events carry no browser name. Whether the two events of 24 and 26 December
of LANBILDER-8 were crawlers: no request at the same second was found in the log.

## Sentry's list

Done 2026-12-28 13:42 on the operator's word (question 412: "412: A"): the three mended issues are marked as
resolved, the five others are archived until they escalate. Read back: 8 of 8 in the right state, 0 unresolved.
Sentry opens a resolved issue again by itself if the error returns.
