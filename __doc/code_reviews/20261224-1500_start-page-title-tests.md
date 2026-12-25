# Test review: the start page title (sprint 26, T-01)

Scope: `homeTitle` and the start page branch of `pageTitle` in `shared/pageTitle.ts`, and its use in
`backend/pages.ts`. Tests: `backend/generate.test.ts`, `frontend/src/hooks/useDocumentTitle.test.tsx`.
Commands: `npm test` in `backend/` (41 of 41 files), `npm run test:run` in `frontend/` (1,692), `npm run lint`, both
type checks, `npm run build`, `check:dist`, `size-check`. Coverage is not measured for the backend scripts; the paths
are listed below.

## [QA Architect] First review
Two existing tests expected the bare site name on the start page and failed, which is the wanted signal. Nothing yet
said what another site gets, or that the longer title stays on the start page only.

## [Senior Test Engineer] First round
The two expectations are changed to the chosen title. New assertions: another site name is returned as it is, an
empty name gives nothing invented, the root album of another site keeps its name.

## [QA Architect] Second review
Boundaries: the name with other case and outer spaces, a photo in the root album (must keep the short name), and a
page without an album such as search (short name). All three added. Five deliberate faults, one at a time: the early
return removed, the return applied to photos too, the title given to every site, an exact-case comparison, the static
page left on the site name. 5 of 5 caught, the first by the app's test and the rest by the backend's.

## [QA Architect] Verdict
Approved. Paths: start page static (generated page of the fixture), start page in the app, other site, empty name,
case and spaces, root photo, no album. Good path 4, bad or boundary path 4.
