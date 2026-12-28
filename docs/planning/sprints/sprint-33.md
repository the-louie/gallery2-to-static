# Sprint 33 — build what the operator chose on 2026-12-26: the GPS cleaning script and the photo share title

**Status:** done (closed 2026-12-26)
**Current ticket:** none
**Last completed:** T-02 (`done`, branch commit, head `b92d091`)
**Budget:** 5 h estimated (below the band of 20 to 40 h: no other row is free, every other open row waits for a date, hosting or is parked)

## Goal

Both answers of 2026-12-26 are built and tested, so that Monday's and 2 January's deploys only have to run them.

## Demo

On copies of the 31 originals: the script's output shows 31 files without a GPS field, picture data and all other fields the same, old files saved. On trial pages from the database copy: a shared photo link with a file-name title shows the describing text as title and the LAN party's description.

## Tickets

| ID | Title | Est h | Deps | From | Status | Notes |
|---|---|---:|---|---|---|---|
| T-01 | Script that removes the GPS field from a list of originals, tested on copies | 2 | | PRIV-03 | done | **PRIV-03: write and test the script that removes the GPS field from a list of originals.** Free. Done when: a script in `deploy/` takes a folder of originals and a list of files, saves each old file under a dated folder first (and checks the saved copy by checksum), removes only the GPS block with `exiftool -gps:all=` (the command uploads use), keeps the file time, and for every file proves that the picture data is byte for byte the same and that every other field (serial numbers, names included) is unchanged; it stops at the first file that fails and puts the old file back; a second run changes nothing. Tested on copies of the 31 files in a scratch folder on the VM (exiftool 13.25 is there, not on claude-host), never on the originals; the way back (copy the saved files over) is tested on those copies too. Est 2 h. Source: question 283. Not live: the run on the originals is PRIV-02 (2026-12-28, after the deploy). Result: `backend/cleanGps.ts`, 147 assertions; readers' and test report `__doc/code_reviews/20261226-1355_clean-gps-tests.md` (three readers, the third: "Yes, run it as it is"); on copies of the 31 real files with the real exiftool: 31 cleaned, picture data equal 31 of 31, way back works. Landed in `05d10f2`. |
| T-02 | A shared photo link shows a describing title and the LAN party's description | 3 | | SEO-30 | done | **SEO-30: a shared link to a photo shows a describing title and the LAN party's description.** Free (the build; it goes live with the structured data, SEO-14, on 2027-01-02). The operator's answer to question 238, relayed by PM 2026-12-26, exact words: "description text + the lanparty description for seo purposes". PM's reading, which is built: when a photo's title is only a file name (42,562 of 57,430 photos in the copy of 2026-12-24), the share title (`og:title`) and the photo's `name` in the structured data are the describing text that is already the picture's `alt` ("Martin Öjes, DreamHack Summer 2004, bild 21 av 21"), and the description (`description`, `og:description`, the structured data's `description`) is the LAN party's description; a photo with a real title keeps title and description as today. The party is the first album from the top whose name holds a number, else the top album; 181 of 217 parties have a description (median 176 characters, longest 927; cut at a word as today), which covers 40,862 of the 42,562 file-name photos; without one the description stays as today (the album's own, else the site's). Built on `seo-14-structured-data` (worktree `/code/lanbilder2/wt/seo-14`), `PAGES_VERSION` 8. The split between title and description is one function in `shared/pageTitle.ts` with tests, because the seo session has its say on Monday 2026-12-28 and may want it changed. Done when: tests, all gates, trial pages on the database copy with counts of pages changed. Est 3 h. Source: Sprint 32 T-02, question 238. Not live: goes out with the structured data (SEO-14, 2027-01-02). Result: built on `seo-14-structured-data`, head `b25b586` after the closing review's fixes (`b92d091` at the close of the ticket; master merged in); 45 of 45 backend test files, frontend 1,721 tests, all gates; trial pages: 50,922 of 57,321 photo pages get the describing title, 48,449 of them a description (the row's 42,562 and 40,862 came from a rough query); report `__doc/code_reviews/20261226-1402_photo-share-title-tests.md` on the branch. |

## Scope changes

None.

## Retro

Closed 2026-12-26. Closing review: `__doc/code_reviews/20261226-1415_sprint-33-closing-review.md` (three reviewers; 13 findings: 1 high, 2 medium and 8 low fixed, 1 low accepted, 1 medium as backlog row GEN-01).

Shipped (built and tested, nothing live):
- T-01: `backend/cleanGps.ts`, the script that takes the GPS block out of a list of originals. Three readers before the close, a fourth in the closing review; with the real exiftool on copies of the 31 files: 31 cleaned, picture data equal 31 of 31, way back works. The run on the originals is PRIV-02 (2026-12-28, after the deploy).
- T-02: the share title of photo links on `seo-14-structured-data` (head `b25b586`): 50,922 of 57,321 photo pages get the describing text as share title, 48,449 of them the LAN party's description. Goes live with the structured data (SEO-14, 2027-01-02), after the seo session's word on the split.

Not shipped: nothing.

Estimates: 5 h planned (2 + 3). T-01 took about three times its estimate: the readers broke the first version three ways and the second in two, and each round was tested on the server. T-02 was close to its estimate before the closing review, which added about as much again (the stale pages below an edited party, and the app's own tags).

What changed in the backlog: PRIV-02 holds the exact run command; SEO-14 names the new head and the extra files; new row GEN-01 (albums below an album that is still being edited).

Commits: T-01's close and T-02's start share one commit (`cc5edfc`); the three-commit split was not kept there.

Lessons:
- Lesson: a value in an album file that comes from an album above it (here the party's description) stayed old below an edit, because only the edited album and its parent are marked; found by the closing review, not by me. → a test in `backend/albums.test.ts` (title, description, event date mark the subtree; the root does not) and a line in the project's `CLAUDE.md` on the branch (commit `b25b586`).
- Lesson: a time of day written from feeling was wrong again (a report named 15:00 at 13:57), after the same in Sprint 32, where it was only noted. → session memory `read-the-clock-for-times.md`: the name comes from `date` in the same command. Moved up from a note; there is no stronger place in this project for it.
- Lesson: the first version of a script that changes live files broke three of its six promises under an independent reader although its own tests were green. → nothing new: the rule that such a script is read before the close is in `sprint-loop` since today, and it worked; said to PM as a confirmation.

Old lessons checked (Sprint 32): skills were invoked with the Skill tool throughout; the time lesson repeated (see above).
