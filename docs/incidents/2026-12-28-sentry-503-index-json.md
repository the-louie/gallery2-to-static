# Sentry: 31 x "Failed to load index.json: 503 Service Unavailable", 19 to 26 December 2026

Asked by the operator through PM on 2026-12-28: who got the 503, when, and did real visitors see it?
Source of the count: Sentry's weekly report in the operator's mail of 2026-12-26 (31 events in project lanbilder, one
ongoing issue). Written 2026-12-28 by the lanbilder session with the hosting session's Cloudflare figures.

## Answer

Nobody got a 503 from lanbilder.se. Neither the web server nor Cloudflare sent one for the data file in that week.
The text of the error shows that the answer was made on the visitor's side, most likely inside a crawler that
renders pages and refuses or fakes the page's extra requests. Nothing was down and nothing needs mending on the site.
Who the 31 clients were (which program, from where, and on which days) is visible only in Sentry, which this session
cannot read; that part is not verified.

## Evidence

| Where | Period | What it shows |
|---|---|---|
| nginx on lanbilder2, access logs of lanbilder.se | 14 to 28 December | 566,990 requests, 0 answers of 500 or above. `/data/index.json`: 9,497 x 200 and 345 x 304, nothing else. The error log holds one line in the period (a refused `HEAD /api/view/7`, 21 December 02:00). |
| Cloudflare (hosting, lightly sampled, 1 request in 1.1 to 1.3) | 18 to 28 December | All of `/data/`: 16,225 x 200, 2,249 x 304, 77 x 499, 8 x 404, 9 x 301, no 5xx. 0 blocks or challenges on `/data/`; the site's challenges answer 403, not 503. One 503 on the whole site, on Cloudflare's own challenge script, 23 December. |
| The app, `frontend/src/utils/dataLoader.ts` (`fetchIndex`) | | The message is built as `Failed to load index.json: <status> <statusText>`. Browsers reach lanbilder.se over HTTP/2 or HTTP/3, where an answer has no status text, so a real 503 from Cloudflare would read "503 " with nothing after it. "Service Unavailable" means the answer came over HTTP/1.1 or was made by the client itself: a rendering crawler, a proxy or an extension. |
| Who fetches the data file (nginx, 19 to 26 December, browser family only) | | Of about 5,600 fetches: 781 by named bots, 242 by Chrome 99 (a version from 2022, typical of crawlers), 44 by headless Chrome, 4,341 without a browser name (2,300 of them are the site's own uptime check, every 5 minutes); under 200 by current browsers. Programs, not people, are most of those who load the app at all. |

What a person would have seen if the index had really failed is not tried here: every album and photo address is
static HTML first, so the content is in the page before the app loads the index.

## Double check (operator 2026-12-28: "403 doublecheck, but leave it if it is noise")

Tried in a real browser (Chrome 150, headless, 2026-12-28) on lanbilder.se: the page's own `fetch` of `/data/index.json`
(200), of a missing data file (404) and of a missing page (404) all gave an empty status text, over `h2` and `h3`. So a
browser that talks to lanbilder.se directly cannot produce the words "Service Unavailable"; the 31 events came from
programs that fetch through something of their own. Named bots alone fetched the data file 781 times in the week, so
bots do run the app. Verdict: noise. Left as it is; nothing changed on the site or in Sentry.

## What was not the cause

- The nightly job (04:10 to 04:20): it writes new files beside the old ones and swaps them; no 5xx in the logs at those times.
- The deploys of 24 December: 0 answers of 500 or above on that day.
- The rate limit in nginx: a zone for the view counter is defined (`lbview`, 10 requests a second); a rate limit would answer 503, and no such answer is in the logs, for any address.
- A Cloudflare rule: none acted on `/data/`.

## Left to do

Nothing. The clients' names stay unknown (only Sentry has them, and the operator chose not to look further). Keeping
such events out of Sentry is the parked backlog row BOT-01c (operator 2026-12-03, "wait on bot").
