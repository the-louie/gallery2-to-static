#!/bin/sh
# lanbilder nightly (Sprint 15 T-09): fold the view counts into the pages, regenerate the changed
# branches, back up the data master (the 30 newest copies are kept, older ones deleted). Run as user lanbilder by lanbilder-nightly.timer.
set -e
A=/mnt/storage/lanbilder-app
DB=${GALLERY_DB:-$A/db/gallery.sqlite}
B=${BACKUP_DIR:-/mnt/storage/backup}
cd $A/backend
/usr/bin/node --no-warnings=ExperimentalWarning generate.ts --fold-views --db "$DB"
/usr/bin/node --no-warnings=ExperimentalWarning -e "const {DatabaseSync}=require('node:sqlite'); const db=new DatabaseSync(process.argv[1]); db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db.close()" "$DB"
mkdir -p "$B"
cp -p "$DB" "$B/gallery-$(date +%Y%m%d-%H%M).sqlite"
# Keep the 30 newest nightly copies and delete the older ones. Only names of the form gallery-YYYYMMDD-HHMM.sqlite
# count: a copy made by hand under another name is never deleted. Newest means by name (the names are dates): the
# copies carry the database's own file time (cp -p), which is equal for nights without a change, so the time cannot
# order them (the test backend/nightlyPrune.test.ts runs this line).
ls -1r "$B"/gallery-[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]-[0-9][0-9][0-9][0-9].sqlite | tail -n +31 | while read -r old; do rm -f -- "$old"; done
echo "nightly done: $(date -Is)"
