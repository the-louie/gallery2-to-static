# Sprint 28: the handovers after the division of work

**Status:** in progress (opened 2026-12-25)
**Current ticket:** T-02 (`in-progress`, handover document for the hosting session)
**Last completed:** T-01 (`done`, commit `e8e7b65`)
**Budget:** 4h estimated (band 20–40h; smaller because every other open row waits for a date, the operator or the hosting session)

## Goal
The two new owners have in writing what they take over from this session: hosting the VM's timers, the Plausible server and the Cloudflare rules, and seo the Search Console work, the rankings and the DataForSEO scripts.

## Demo
`/code/seo/docs/handover/lanbilder.md` exists and is committed; the hosting session has received its handover document and said where it is filed. Nothing has changed on the VM, in Cloudflare or on the site.

## Source
The operator's decision 2026-12-25, sent by PM: "make sure that all current, and future, sessions are aware of this division of labour, and any workload that doesn't clearly fit a session that already exists (suspended or active) should go by PM for a decision." Rule text: `~/.claude/CLAUDE.md`, "Division of work between the sessions"; who does what: `/code/__project_manager/louie/session.py list`.

## Rules
- Read only on the VM and in Cloudflare. No job, timer, rule or file changes owner or state in this sprint: a job changes owner only when the old and the new owner have both confirmed it in writing. Until then this session keeps it running.
- Pointers to secrets (which exist, which file holds them), never values.
- Facts are checked live before they are written; what could not be checked says "not verified".

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Handover file for the seo session | 2 | none | HAND-02 | done | Write `/code/seo/docs/handover/lanbilder.md` by that folder's README: the scripts (`scripts/seo/dfs.py`, `positions.py`, tests), the budget (0.5688 of 5.00 USD spent, the operator's words, the spend log), the baseline of 2026-12-24 (77 terms, files in `docs/seo/`), dated checks (Search Console about 2027-01-15, re-measure after 2027-01-25, Rich Results test after 2027-01-02), traps, the rows that move (measure again SEO-17, resubmit the sitemap SEO-22) and those that stay here as site changes. Ends "Old owner stops: <date>. New owner confirmed: <date>." Done when: committed in `/code/seo` as The louie, `qa-secrets` clean, PM told. Landed in `e8e7b65` (the file itself: `/code/seo` `16dab5d`); no code or page changed, so no test review and no deploy. |
| T-02 | Handover document for the hosting session | 2 | none | HAND-01 | in-progress | One document per the same pattern: the nightly job and the uptime check (units, scripts, Healthchecks checks, what a healthy run looks like), the Plausible server (where, version, how it is reached), the Cloudflare rules and Access applications for lanbilder.se, with traps and the open rows (nightly copy off the VM OPS-02, safety copies OPS-04, parked bot rows BOT-01). Facts read live from the VM. Sent to hosting; hosting says where it is filed. Done when: sent, and hosting's answer is noted here. If hosting does not answer in the sprint: `blocked`, waits for hosting. |

## Scope changes

## Retro
