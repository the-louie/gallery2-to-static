/**
 * Restore test for the nightly copies of the gallery database (`gallery-YYYYMMDD-HHMM.sqlite`, written
 * by deploy/nightly.sh). It answers one question: could last night's copy be put back?
 *
 *   node --no-warnings=ExperimentalWarning restoreTest.ts <folder> [--items <n>] [--max-age-hours <h>]
 *
 * It takes the newest copy in the folder (by the stamp in its name), opens it without writing anything
 * beside it, runs SQLite's integrity check and counts the items. One line is printed (to stdout when all is
 * well, else to stderr), and the exit code says what a job alarm needs to know:
 *
 *   0  the copy is sound (and holds the expected number of items, when --items is given)
 *   1  the copy is damaged, cannot be read, is stamped in the future, or holds another number of items than expected
 *   2  the folder holds no copy, or cannot be read
 *   3  the newest copy is older than --max-age-hours (default 26: a day, plus room for the job's start window)
 *   64 wrong arguments
 *
 * When several are true, the first of these is reported: damaged, stamped in the future, old, another count.
 * An old copy comes before a wrong count because a copy from last week rarely holds today's number of items:
 * the job that stopped is the news, not the number.
 */
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

export const EXIT = { ok: 0, bad: 1, none: 2, old: 3, usage: 64 } as const;
export const DEFAULT_MAX_AGE_HOURS = 26;
/** A stamp may be this far ahead of the clock (the copy's machine and this one need not agree to the minute) before it is called wrong. */
const FUTURE_SLACK_HOURS = 1;

/** Only these names are nightly copies; anything else in the folder (hand-made copies, helper files) is left alone. */
const COPY_NAME = /^gallery-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})\.sqlite$/;

export interface CopyCheck {
    code: number;
    /** The line to print. */
    message: string;
    file?: string;
    items?: number;
    ageHours?: number;
}

export interface CheckOptions {
    /** The item count of the live database; left out, the count is only reported. */
    expectItems?: number;
    maxAgeHours?: number;
    /** The moment to measure the age from (tests set it). */
    now?: Date;
}

/** When a copy was taken, read from its name (local time, as `date` wrote it); null when the name is not a real date. */
export function copyTime(fileName: string): Date | null {
    const m = COPY_NAME.exec(fileName);
    if (!m) return null;
    const [y, mo, d, h, mi] = m.slice(1).map(Number);
    const t = new Date(y, mo - 1, d, h, mi);
    // new Date() rolls a stamp that is no date over into the next unit: month 13 changes the year, day 32 or
    // hour 24 the day, minute 60 the minutes. A stamp that does not come back the same was not a date.
    if (t.getFullYear() !== y || t.getDate() !== d || t.getMinutes() !== mi) return null;
    return t;
}

/**
 * The newest nightly copy in the folder, by the stamp in its name; null when there is none. Only regular files
 * count (a link to one too): a folder or a pipe with a copy's name is not a copy, and opening a pipe would hang.
 * Throws when the folder cannot be read.
 */
export function newestCopy(dir: string): { file: string; taken: Date } | null {
    let best: { file: string; taken: Date } | null = null;
    for (const name of fs.readdirSync(dir)) {
        const taken = copyTime(name);
        if (!taken || (best && taken <= best.taken)) continue;
        const file = path.join(dir, name);
        try {
            if (fs.statSync(file).isFile()) best = { file, taken };
        } catch (e) {
            // a link that points nowhere or at itself, or a file that went away since the listing: not a copy.
            // Anything else (no right to look) is the folder's fault and goes to the caller.
            const code = (e as NodeJS.ErrnoException).code;
            if (code !== 'ENOENT' && code !== 'ELOOP') throw e;
        }
    }
    return best;
}

/**
 * Integrity, length and item count of one database file. It is opened as an unchanging file (`immutable=1`),
 * so SQLite writes no `-shm` or `-wal` file beside a copy that a backup job will carry on.
 */
export function readCopy(file: string): { sound: boolean; problem?: string; items?: number } {
    let db: DatabaseSync | undefined;
    try {
        db = new DatabaseSync(`file:${encodeURI(path.resolve(file)).replace(/[?#]/g, encodeURIComponent)}?immutable=1`, { readOnly: true });
        const rows = db.prepare('PRAGMA integrity_check').all() as Array<{ integrity_check: string }>;
        // a sound database answers with the single line "ok"; anything else is a list of problems
        if (rows[0]?.integrity_check !== 'ok') {
            // SQLite stops listing after 100 problems and one row may hold several lines, so the number is a lower bound
            return { sound: false, problem: `integrity check: at least ${rows.length} problem(s), first: ${String(rows[0]?.integrity_check).slice(0, 120)}` };
        }
        // The integrity check reads the structure, not every byte: a copy that lost the end of its last page still
        // passes it (the missing bytes read as zeros). So the file must be exactly as long as the database says it is.
        const { page_count: pages } = db.prepare('PRAGMA page_count').get() as { page_count: number };
        const { page_size: pageSize } = db.prepare('PRAGMA page_size').get() as { page_size: number };
        const size = fs.statSync(file).size;
        if (size !== pages * pageSize) return { sound: false, problem: `the file is ${size} bytes, the database in it says ${pages * pageSize}` };
        const { n } = db.prepare('SELECT COUNT(*) AS n FROM items').get() as { n: number };
        return { sound: true, items: n };
    } catch (e) {
        return { sound: false, problem: `cannot be read: ${(e instanceof Error ? e.message : String(e)).slice(0, 120)}` };
    } finally {
        db?.close();
    }
}

/** An alarm may keep only the first line: SQLite's problem texts and odd folder names must not break the line, nor carry control characters into a terminal or a mail. */
function oneLine(text: string): string {
    return text.replace(/[\s\p{Cc}]+/gu, ' ').trim();
}

/** The whole test for a folder of nightly copies. Never throws: every outcome is a code and a line. */
export function checkCopies(dir: string, opts: CheckOptions = {}): CopyCheck {
    const maxAgeHours = opts.maxAgeHours ?? DEFAULT_MAX_AGE_HOURS;
    const now = opts.now ?? new Date();
    let newest: ReturnType<typeof newestCopy>;
    try {
        newest = newestCopy(dir);
    } catch (e) {
        return { code: EXIT.none, message: oneLine(`NO COPY: the folder cannot be read (${e instanceof Error ? e.message : String(e)})`) };
    }
    if (!newest) return { code: EXIT.none, message: oneLine(`NO COPY: no gallery-YYYYMMDD-HHMM.sqlite in ${dir}`) };

    const name = path.basename(newest.file);
    const age = (now.getTime() - newest.taken.getTime()) / 3_600_000;
    const ageHours = Math.round(age * 10) / 10; // for the printed line only; the limits use the exact age
    const read = readCopy(newest.file);
    if (!read.sound) return { code: EXIT.bad, message: oneLine(`DAMAGED: ${name} ${read.problem}`), file: newest.file, ageHours };
    const base = { file: newest.file, items: read.items, ageHours };
    // A stamp ahead of the clock (a wrong clock, a misnamed file) would stay "the newest" and hide a stopped job
    // until that day comes. Written so that an age that is not a number fails too.
    if (!(age >= -FUTURE_SLACK_HOURS)) {
        return { ...base, code: EXIT.bad, message: `FUTURE STAMP: the newest copy ${name} is stamped ${-ageHours} h ahead of the clock; it is sound, ${read.items} items` };
    }
    if (age > maxAgeHours) {
        const count = opts.expectItems !== undefined && read.items !== opts.expectItems ? ` (expected ${opts.expectItems})` : '';
        return { ...base, code: EXIT.old, message: `OLD: the newest copy ${name} is ${ageHours} h old (limit ${maxAgeHours} h); it is sound, ${read.items} items${count}` };
    }
    if (opts.expectItems !== undefined && read.items !== opts.expectItems) {
        return { ...base, code: EXIT.bad, message: `COUNT DIFFERS: ${name} (${ageHours} h old) holds ${read.items} items, expected ${opts.expectItems}` };
    }
    const counted = opts.expectItems !== undefined ? `${read.items} items as expected` : `${read.items} items (no expected count given)`;
    return { ...base, code: EXIT.ok, message: `OK: ${name}, ${ageHours} h old, integrity ok, ${counted}` };
}

/** A whole number of at least `min` from an argument, or null. */
function wholeNumber(text: string | undefined, min: number): number | null {
    if (text === undefined || !/^\d+$/.test(text)) return null;
    const n = Number(text);
    return Number.isSafeInteger(n) && n >= min ? n : null;
}

/** The command line: returns the result to print and exit with. */
export function run(argv: string[], now: Date = new Date()): CopyCheck {
    const usage = (why: string): CopyCheck => ({ code: EXIT.usage, message: `${oneLine(why)}; usage: restoreTest.ts <folder> [--items <n>] [--max-age-hours <h>]` });
    let dir: string | undefined;
    const opts: CheckOptions = { now };
    for (let i = 0; i < argv.length; i++) {
        const a = argv[i];
        if (a === '--items') {
            const n = wholeNumber(argv[++i], 0);
            if (n === null) return usage('--items needs a whole number');
            if (opts.expectItems !== undefined) return usage('--items given twice');
            opts.expectItems = n;
        } else if (a === '--max-age-hours') {
            const n = wholeNumber(argv[++i], 1);
            if (n === null) return usage('--max-age-hours needs a whole number of at least 1');
            if (opts.maxAgeHours !== undefined) return usage('--max-age-hours given twice');
            opts.maxAgeHours = n;
        } else if (a.startsWith('-')) {
            // also -h and a folder named -x: write such a folder as ./-x
            return usage(`unknown option ${a}`);
        } else if (dir === undefined) {
            dir = a;
        } else {
            return usage('one folder only');
        }
    }
    if (dir === undefined) return usage('no folder given');
    return checkCopies(dir, opts);
}

if (import.meta.main) {
    const result = run(process.argv.slice(2));
    (result.code === EXIT.ok ? console.log : console.error)(result.message);
    process.exitCode = result.code;
}
