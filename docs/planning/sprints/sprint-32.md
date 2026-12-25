# Sprint 32: do the published pictures say where they were taken?

**Status:** in progress (opened 2026-12-25)
**Current ticket:** T-01 (`in-progress`, count published files with a GPS position)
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
| T-01 | Count published files with a GPS position | 3 | none | PRIV-01 | in-progress | A small reader in the repo (`scripts/privacy/`, standard library only, with tests) that walks a file's metadata blocks: GPS in EXIF (a GPS block with a latitude), GPS in XMP, position text in videos; also camera serial number and owner or artist name. Run on the VM over every published file of every size, read only; a sample read in full to see whether anything hides behind the first picture. Check in the code what the upload pipeline and the 1024px and thumbnail makers keep. Done when: the counts are in the done log and sent to PM; with a find, the question is on the board. |

## Scope changes

## Retro
