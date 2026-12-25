# Closing review, sprint 27: the nightly clean-up of database copies and the start page's share title

## Summary of the changes
Three pieces of code changed since the sprint opened (`1c16664`): the clean-up line of `deploy/nightly.sh`, which
now deletes nightly database copies older than the 30 newest, `renderAlbumPage` in `backend/pages.ts` and the
head of `frontend/src/pages/HomePage.tsx`, which give the start page's share title (`og:title`) the same text as
the page title. One reviewer read the three pieces, their callers (`renderPage`, `useDocumentHead`) and ran the
three test files. `PROJECT_RULES.md` was used as it is.

## Ledger
| Function | Bugs | Side effects | Does what is intended | Leakage | Robustness |
|---|---|---|---|---|---|
| `deploy/nightly.sh`, clean-up line | one, fixed (order on equal file times) | none, only nightly names can be deleted | yes | none | good after the fix |
| `backend/pages.ts` `renderAlbumPage` | none | none, heading and `og:site_name` unchanged | yes | none, the value is escaped | one low finding, left |
| `frontend/src/pages/HomePage.tsx` head | none | none | yes | none | good, no tag while the name is unknown |
| seam `renderAlbumPage` to `renderPage` | none | none | yes | none | see the empty name finding |
| seam `HomePage` to `useDocumentHead` | none | none | yes | none | an empty or null title removes the tag |

## Findings
| Issue | Severity | Description | Suggested fix | Status |
|---|---|---|---|---|
| Equal file times could delete the newest copy | low | The copies carry the database's own file time (`cp -p`). On nights without a change the times are equal, `ls -1t` then orders by name from A to Z, and with 31 copies of equal time the newest name is the one deleted. The deleted copy would hold the same content as the kept ones. | Order by name, the names are dates (`ls -1r`). | Fixed in `T-01: fix`, with two new test cases (the name decides against the time; all times equal). Why: the copy just made must never be the one that goes. On the VM since 18:08. |
| Empty `og:title` on the static start page of a site without a name | low | `homeTitle('')` is an empty text, which `renderPage` writes as `content=""`; the app writes no tag then. The same happened before the change, with the site name. | Skip an empty `og:title` in `renderPage`. | Left. It cannot happen on lanbilder.se, the generator is never run without a site name there, and the test states the present behaviour. |
| Two comments described the change | low | `HomePage.tsx` "as before", `nightlyPrune.test.ts` "The old behaviour is gone". | Say what the code does. | Fixed in `T-01: fix` and `T-02: fix`. |
| Files renamed by the old line stay | low | The new line never removes `.pruned-*` files. | Delete them once. | Done before the review: the 32 files were deleted on the operator's typed yes, 0 left. |

## After the fixes
Backend 42 of 42 test files pass, the type check passes, six deliberate faults in the clean-up line all make the
test fail. Frontend lint passes, the 8 tests of `HomePage.test.tsx` pass. The reviewer was not asked again: the
fix is one option of one command, and its two new test cases fail with the old option.
