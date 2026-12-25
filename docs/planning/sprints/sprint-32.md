# Sprint 32: do the published pictures say where they were taken?

**Status:** in progress (opened 2026-12-25)
**Current ticket:** T-01 (`blocked`, count published files with a GPS position; waits for the scan's result file `/home/claude/lanbilder-gps-scan/DONE.txt` (not empty), from the job `lanbilder-gps-scan.service`, since 2026-12-25 17:05)
**Last completed:** none
**Budget:** 3h estimated (band 20–40h; smaller because every other open row waits for a date, the operator or another session)

## Goal
We know, with a number, whether any picture or video that lanbilder.se publishes carries the GPS position where it was taken, and what other personal details (serial numbers, names) the files hold.

## Demo
A count per published size (originals, 1024px copies, thumbnails): files read, files with a position in EXIF or XMP, videos, and how many carry a camera serial number or an owner or artist name. If any position is found: a question on the board with the number and the options, and nothing changed.

## Source
PM 2026-12-25, after louie.se was found to have 956 public files with a position since 2020 (fixed there on the operator's yes for louie.se only): "check whether photos or videos that lanbilder.se publishes contain the GPS position where they were taken", as a backlog row and a ticket; read only, at low priority on the disk; "If you find any, change nothing yet".

## Rules
- Read only on the VM, with `nice` and `ionice -c3`; nothing is written there. No picture is changed, no cache cleared.
- The files hold personal details: the result is counts and album paths, never positions, names or serial numbers themselves.

## Tickets
| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Count published files with a GPS position | 3 | none | PRIV-01 | blocked | Blocked: waits for the scan's result file `/home/claude/lanbilder-gps-scan/DONE.txt` (not empty), from the job `lanbilder-gps-scan.service`, since 2026-12-25 17:05; set it back to `todo` then. A small reader in the repo (`scripts/privacy/`, standard library only, with tests) that walks a file's metadata blocks: GPS in EXIF (a GPS block with a latitude), GPS in XMP, position text in videos; also camera serial number and owner or artist name. Run on the VM over every published file of every size, read only; a sample read in full to see whether anything hides behind the first picture. Check in the code what the upload pipeline and the 1024px and thumbnail makers keep. Done when: the counts are in the done log and sent to PM; with a find, the question is on the board. |

## Scope changes

## Retro

## State at suspension (2026-12-25 17:10)

T-01 is `blocked` on the scan's result; the scan runs on without the session.

- Method changed: `exiftool` 13.25 on the VM (already installed there) reads every file, not a reader of our own in `scripts/privacy/`. No code is added to the repo.
- First scan (in the session, 12:03 to 16:55, stopped): 49,176 originals read. Result file `/home/claude/lanbilder-gps-scan/part1.txt`.
- Rest (106,429 files: 8,146 originals, 40,900 copies at 1024 px, 57,383 thumbnails, 4 of them without a file ending) runs as the user unit `lanbilder-gps-scan.service` on claude-host (`systemd-run --user`, script `/home/claude/lanbilder-gps-scan/scan-rest.sh`), read only, `nice 19` and `ionice -c3` on the VM. It writes `part2.txt` and, when all are read, `DONE.txt` with the counts in the same folder.
- So far: 31 files have a GPS field, all in `dreamhack/dhs10/nayya_001`, and all 31 hold the empty position 0, 0. No real position found.
- Code read: `backend/upload.ts` removes the GPS block of new uploads with exiftool and keeps the other EXIF fields; a position stored only in XMP would stay. `backend/generateThumbnail.ts` and the resize step do not ask sharp to keep metadata.
- When `DONE.txt` is there: check it says "complete" (else read `err2.txt` and scan the missing files); count per tree the files with a position (fields 2 to 4 of a line), and for each one check on the VM whether the position is 0, 0 (print counts only, never a position); count serial numbers (fields 5 to 7) and names (fields 8 to 12); sample 200 originals without `-fast`. Then the done log (`TODO-done.md`, PRIV-01), the numbers to PM, and the retro. A real position found: change nothing, put the question on the board with the number and the options; a fix needs Cloudflare's cache cleared (through hosting).
- After the close, remove `/home/claude/lanbilder-gps-scan/` and `/tmp/claude-1001/s/169771906342/scratchpad/gps/` (my own scratch output).
