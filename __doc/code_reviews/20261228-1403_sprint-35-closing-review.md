# Closing review of Sprint 35: the page reloads by itself when a code file fails to load

Scope: the sprint's only code change, on master (`dfe7a6f`, the test commit, `36e334c`, `7acaf8f`):
`frontend/src/utils/moduleLoadReload.ts` (new: `readMark`, `canReloadForModuleLoadError`, `reloadForModuleLoadError`)
and `frontend/src/components/ErrorBoundary/ErrorBoundary.tsx` (`getDerivedStateFromError`, `componentDidCatch`,
`componentWillUnmount`, `logAndReport`, `resetError`, `render`). Rules: `PROJECT_RULES.md` as it is.

How it was reviewed: three independent readers, each a new agent on the opus model, read and ran the code during the
ticket without editing it. The first read the first design, the second the whole changed design, the third the last
commit. No code changed after the third reading, so no further reader was started for this report. Callers and other
paths were traced by the readers: the boundary is mounted once in `main.tsx`; every lazy route and the Lightbox reach it;
the lazy imports of Sentry and web-vitals do not; no other code writes the storage key; `PageLoader` is in the entry
bundle and needs no provider.

## Ledger

| Function or seam | Bugs | Side effects | Does what it says | Leakage | Robustness |
|---|---|---|---|---|---|
| `readMark` | pass | pass, reads only | pass | pass | pass: a throwing, missing or garbled store gives "unknown" |
| `canReloadForModuleLoadError` | pass after fixes 1, 2, 4 | pass, reads only | pass | pass | pass |
| `reloadForModuleLoadError` | pass after fix 1 | writes one storage key, reloads the page; both documented | pass | pass: the mark holds a count and a time only | pass |
| `componentDidCatch` with the 10 s timer | pass after fixes 3, 5 | one timer, cleared on unmount, reset and a second error | pass | pass | pass |
| `render` while the reload starts | pass after fix 6 | pass | pass | pass | pass |
| Error boundary to `reportError` | pass | pass | pass: reported only when the reload did not help or stalled | pass | accepted point 9 |

## Findings

| # | Issue | Severity | Description | Fix | Status |
|---|---|---|---|---|---|
| 1 | A browser that drops storage writes silently reloaded on every load | Low to meet, severe if met | 20 loads, 20 reloads | The mark is read back, reload only when it matches. Why: a write that does not throw is not a write that happened | fixed, `36e334c` |
| 2 | A slow endless loop | Low | A file that fails later than 60 s after each load gave one reload a minute for ever | The mark counts: at most 3 automatic reloads per tab. Why: a time guard alone cannot end | fixed, `36e334c` |
| 3 | An empty page for good when the reload does not happen | Medium | Stop pressed, or the browser refuses | After 10 s the error page shows and the error is reported | fixed, `36e334c` |
| 4 | A reload while offline | Medium | The browser's own offline page replaced the app's error page | No reload when `navigator.onLine` is false | fixed, `36e334c` |
| 5 | The waiting timer outlived a reset or a second error | Low | The same error could be reported twice | Cleared in `resetError` and at the start of `componentDidCatch` | fixed, `7acaf8f` |
| 6 | An empty page for up to 10 s on a slow connection | Low | | The page loader shows while the reload starts | fixed, `7acaf8f` |
| 7 | Storage that is lost on every reload gives unlimited reloads | Low | No known browser does this | | accepted |
| 8 | A clock that jumps 60 s or more lets two reloads come closer than 60 s | Low | The count of 3 still holds | | accepted |
| 9 | A second error while the first reload waits, and the reload stalls: the first error is not reported | Low | The visitor sees the error page either way | | accepted |
| 10 | While the network is dead but the browser says it is online, the browser's error page replaces ours | Low | The browser's page has its own reload button | | accepted |
| 11 | Removing one of the two `clearTimeout` calls alone leaves the tests green | Low | Each covers the other's case | Both stay | accepted |

## After the fixes

Master `7acaf8f` and later: 1,732 frontend tests on master, 1,756 on the deployed branch `seo-19-grid-alt` (`8e4eddc`),
1,765 on `seo-14-structured-data` (`e7706ad`); lint 0, type checks 0, build, `check:dist` OK, size check passes, on all
three. 20 of 20 planted faults caught. Test report: `*_reload-on-failed-code-file-tests.md` beside this file.
