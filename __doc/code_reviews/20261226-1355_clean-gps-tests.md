# Test review: the script that takes the GPS block out of published originals

Scope: `backend/cleanGps.ts` and `backend/cleanGps.test.ts` (Sprint 33 T-01). The script changes live data and its whole
purpose is a promise (only the GPS block goes), so three readers who did not write it tried to break it, one after each
round of changes. Their findings are in the second half.

## [QA Architect] First review

Command: `node --no-warnings=ExperimentalWarning backend/cleanGps.test.ts`, passes (89 assertions).
Coverage (`node --no-warnings=ExperimentalWarning --experimental-test-coverage --test backend/cleanGps.test.ts`): lines
98.10 %, branches 94.31 %, functions 100 %.
Deliberate faults (`break-check.py --only backend/cleanGps.ts --only backend/cleanGps.test.ts`, each in a copy): 23 of 27 caught.

Findings:
1. The second byte of the JPEG start marker was not tested.
2. Nothing tested that the saved copy is never written through a link.
3. Nothing tested a write to the original after the comparison began.
4. The check that the saved copy equals the file right after it is written has no test.
5. exiftool is not installed where the tests run. The stand-in keeps fields as text in a real EXIF block and prints
   them in the format the real program printed on the server (`[Group]  Name  : value`). What only the real program
   can show is run on the server, on copies.

## [Senior Test Engineer] First round

Tests added for 1 to 3. 4 stays without a test: it guards against a disk that returns other bytes than were written,
which no test here can make happen, and the guard is one comparison. For 5: four runs on copies of the 31 real files
on the server (below).

## [QA Architect] Second review, after the rework the readers asked for

123, then 145, then 147 assertions; all pass. Coverage: lines 97.18 %, branches 91.36 %, functions 96.15 %. Not covered:
the function that runs the real exiftool (run on the server), the branch where `chown` fails (needs another user's
file), and the branches where a tidy-up or a sync fails after the last rename (the third reader forced both and saw
"cleaned").
Deliberate faults, second round: 23 of 27 caught; the 4 missed are checks that look again after a step whose own
removal is caught (rights and time are verified after they are set; two exclusive writes into a folder that is new or
was just cleared). Third round, on the last changes: 11 of 12, the missed one got a test.
Fitness: about half of the assertions are bad paths (every way the cleaned copy can be wrong, links, a second name,
a full save folder path taken, wrong arguments). Cut off: the second and third readers killed the script at 18 and at
45 points; the original was always the old file or the fully cleaned one, and the next run always went on.
Two at once is not supported and the header says so.

## Verdict

Approved after three cycles. Final numbers: 147 assertions, lines 97.18 %, branches 91.36 %, functions 96.15 %;
type check 0 errors; 44 of 44 backend test files pass.

## The readers

| Round | Found | Done |
|---|---|---|
| 1 | Rights lost under a umask and time below a millisecond; the working copy was written through a planted link; every field ending in "Offset" and all of exiftool's warnings were left out of the comparison; the saved copy lost its owner; a save folder inside the root was accepted three ways; a position outside the EXIF block was called clean; a killed run left a half saved copy that blocked the next; hard links; a moved EXIF block | All fixed: the working copy lives in a folder made new for each file, owner, rights and time are set and then read back to the nanosecond, only one named position field is left out, any field with GPS in its name counts, saved copies are written under another name first, hard links are refused |
| 2 | A link inside the save folder made the original its own saved copy; position fields whose name does not begin with GPS; a fault after the last rename was reported as "as it was"; leftover removal matched any name with the prefix | All fixed; a save folder that is or holds a link is refused |
| 3 | All six fixes hold; killed at 45 points with no bad state; two low points (an older saved copy was given the time of the file as it is now; a slash at the end hid a linked save folder) | Both fixed, with tests. "Yes, run it as it is", one run at a time, way back with `cp -p` |

## On the server, on copies (exiftool 13.25, the real program)

Four runs on fresh copies of the 31 files of `dreamhack/dhs10/nayya_001` in a scratch folder, the last with the final
script (md5 begins 9d0f36ac1069), as root under umask 077: 31 cleaned in 68 s; second run 31 clean already (8 s); 0 fields
with GPS in their name left; exiftool's own image data hash equal for 31 of 31; saved copies equal the old files by
sha256, with owner, rights and time; `cp -p` from the save folder gave the old files back; the real originals were
untouched (sha256 of 31 before and after). The 31 real files: one name each, owner uid 1001, mode 644, no ACLs, no
extended attributes, no GPS-named field outside the EXIF GPS block. The scratch folder is removed.

## Commits

`T-01: script that removes the GPS field from a list of originals` (one commit: the script went through three rounds
before its first commit).
