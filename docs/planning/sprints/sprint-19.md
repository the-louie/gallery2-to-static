# Sprint 19: admin QA round (operator comments 2026-10-26)

**Status:** done (closed 2026-10-26, commit `5233d64`; opened 2026-10-26)
**Current ticket:** —
**Last completed:** T-01 (`done`, commit `afd584c`)

**Goal:** the operator's eight comments after the first real albums and uploads are fixed on the admin site and the generated gallery.

**Demo:** album lists alphabetical in the admin and the classic root; "New sub-album" inside an album; a single breadcrumb entry per album; thumbnails right after upload with a "checking and storing" step shown; the effective highlight marked (no button on it); "Published hh:mm" with the publishing time; an admin can delegate an album from the album page.

| # | Ticket | Backlog | Est | Deps | Status | Acceptance / Notes |
|---|---|---|---|---|---|---|
| T-01 | Admin QA round, items 1–8 | QA2-01..08 | 6h | – | done | Landed in `afd584c`; the sprint was closed in `5233d64`, but this file was left as in progress. Checked again 2026-12-24 against the code: `album_sort` in `backend/tree.ts`, the delegate picker in the admin's album page, the upload steps in `UploadZone.tsx`, the thumbnail at upload (`backend/upload.test.ts`), "Published hh:mm" in `RegenIndicator.tsx`, "New sub-album" in `AlbumToolbar.tsx`, `currentHighlightPhotoId` in `AlbumHighlightPicker.tsx`; the eight backlog rows are in `docs/planning/done.md` ("Pruned 2026-10-26"). 1 albums alphabetical (generator setting `album_sort`, default title; admin lists); 2 delegation from the album page (admin) + answer; 3 upload phases (uploading → checking and storing → done → publishing); 4 thumbnail generated at upload (media row) so the admin shows it at once; 5 publish timing in the indicator + answer; 6 breadcrumb duplicate removed; 7 "New sub-album"; 8 effective highlight marked, button hidden on it (API `currentHighlightPhotoId`) |

## Retro / Demo notes
(filled at sprint end)
