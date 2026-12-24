# Test review: the start page's share title (Sprint 27 T-02)

Scope: `backend/pages.ts` (`renderAlbumPage`, the `og:title` of the root album), `frontend/src/pages/HomePage.tsx`
(`ogTitle`), and their tests in `backend/generate.test.ts` and `frontend/src/pages/HomePage.test.tsx`.
Commands: `npm test` and `npm run typecheck` in `backend/` (42 of 42 files pass), and in `frontend/`
`npm run test:run` (1,695 tests in 122 files pass, 1,692 before), `npm run lint`, `npm run typecheck`,
`npm run typecheck:test`, `npm run build`, `npm run check:dist`, `npm run size-check`.
Coverage: not measured again for the whole project. The two changed lines each have one branch pair, and both
sides of both are run by a test, see the table.

## [QA Architect] Review 1
The first version called `homeTitle(siteName)` in the app without regard to a site name that is not loaded yet
(`null`). The type check stopped it, no test did. Finding: a test for the name that is still loading is missing.
Second finding: the new tests in `HomePage.test.tsx` were placed first in the file and filled the album data
cache, which made an existing test ("displays root album when found") fail, because its request was then
answered from the cache.

## [Senior Test Engineer] Change 1
The app passes no `og:title` while the name is `null`, as before the change, and a test asserts that the tag is
absent then. The new tests stand last in the file, with a comment that says why.

## [QA Architect] Review 2
Looked for: the slogan leaking to album pages, to another site or to a site without a name, and the heading or
`og:site_name` of the start page changing by accident. The backend test now checks `og:title` and `og:site_name`
of every generated album page, the `<h1>` of the start page, and the start page of a site called "My Gallery"
and of one without a name. Four deliberate faults were tried, one at a time, and the code restored after each:
the static page keeps the site name, the static page gives every album the slogan, the app keeps the site name,
the app shows the slogan before the name is known. All four made a test fail. Nothing more found.

| Path | Kind | Covered by |
|---|---|---|
| static start page of lanbilder.se: the slogan | good | `generate.test.ts`, page loop |
| the app's start page on lanbilder.se: the slogan | good | `HomePage.test.tsx` |
| `<h1>` and `og:site_name` of the start page stay "lanbilder.se" | good | `generate.test.ts` |
| an album page keeps its own name | bad (no slogan) | `generate.test.ts`, page loop |
| another site's start page: its own tidied name | bad | `generate.test.ts` |
| a site without a name: empty, no slogan | bad | `generate.test.ts` |
| the app on another site: its own name | bad | `HomePage.test.tsx` |
| the app before the name is loaded: no tag | bad | `HomePage.test.tsx` |

Three good paths and five bad paths.

## Verdict
Approved after two reviews.

## Commits
One: the ticket commit `T-02: the start page's share title carries the slogan`.
