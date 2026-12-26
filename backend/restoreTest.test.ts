/**
 * Tests for the restore test of the nightly database copies (restoreTest.ts).
 * Every database here is made up in a temporary folder; no real copy is read.
 */
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { checkCopies, copyTime, DEFAULT_MAX_AGE_HOURS, EXIT, newestCopy, readCopy, run } from './restoreTest.ts';

/** A small database with `items` rows in an `items` table; `wal` leaves it in the journal mode the live database has. */
function makeDb(file: string, items: number, wal = false): void {
    const db = new DatabaseSync(file);
    if (wal) db.exec('PRAGMA journal_mode = WAL');
    db.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, title TEXT)');
    const ins = db.prepare('INSERT INTO items (title) VALUES (?)');
    for (let i = 0; i < items; i++) ins.run(`item ${i} ${'x'.repeat(200)}`);
    if (wal) db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    db.close();
    for (const ext of ['-wal', '-shm']) fs.rmSync(file + ext, { force: true });
}

function tmpDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'restore-test-'));
}

const NOW = new Date(2026, 11, 25, 9, 0); // 2026-12-25 09:00 local time

function testCopyTime(): void {
    const t = copyTime('gallery-20261225-0415.sqlite');
    assert.ok(t);
    assert.deepEqual([t.getFullYear(), t.getMonth(), t.getDate(), t.getHours(), t.getMinutes()], [2026, 11, 25, 4, 15]);
    // first and last minute of a day, and a leap day, are dates
    assert.ok(copyTime('gallery-20260101-0000.sqlite'));
    assert.ok(copyTime('gallery-20261231-2359.sqlite'));
    assert.ok(copyTime('gallery-20280229-1200.sqlite'));
    // bad path: not a nightly copy's name
    for (const name of [
        'manual-20261224-1445-pre-seo.sqlite', // a hand-made copy
        'gallery-20261225-0415.sqlite-shm', // a helper file beside a copy
        'gallery-20261225-0415.sqlite.bak',
        'gallery-2026122-0415.sqlite', // 7 digits
        'gallery-20261225-415.sqlite',
        'xgallery-20261225-0415.sqlite',
        'gallery.sqlite',
        '',
    ]) assert.equal(copyTime(name), null, name);
    // bad path: the right shape but no such date or time (one past each limit)
    for (const name of ['gallery-20261301-0415.sqlite', 'gallery-20261232-0415.sqlite', 'gallery-20270229-0415.sqlite', 'gallery-20261225-2400.sqlite', 'gallery-20261225-0460.sqlite', 'gallery-20260001-0415.sqlite', 'gallery-20261200-0415.sqlite']) {
        assert.equal(copyTime(name), null, name);
    }
}

function testNewestCopy(): void {
    const dir = tmpDir();
    try {
        assert.equal(newestCopy(dir), null, 'an empty folder has no copy');
        for (const n of ['gallery-20261223-0415.sqlite', 'gallery-20261225-0412.sqlite', 'gallery-20261224-0414.sqlite', 'manual-20261231-0000.sqlite', 'gallery-20261225-0412.sqlite-shm', 'gallery-20269999-0000.sqlite']) {
            fs.writeFileSync(path.join(dir, n), '');
        }
        // the newest by its name, whatever order the folder lists them in and whatever was written last
        assert.equal(path.basename(newestCopy(dir)!.file), 'gallery-20261225-0412.sqlite');
        // two copies of the same day: the later time wins
        fs.writeFileSync(path.join(dir, 'gallery-20261225-0413.sqlite'), '');
        assert.equal(path.basename(newestCopy(dir)!.file), 'gallery-20261225-0413.sqlite');
        assert.throws(() => newestCopy(path.join(dir, 'missing')), 'a folder that does not exist is an error for the caller');
        // bad path: only real files are copies. A folder with a newer name, and a link that points nowhere, are passed over
        fs.mkdirSync(path.join(dir, 'gallery-20261226-0400.sqlite'));
        fs.symlinkSync(path.join(dir, 'nowhere'), path.join(dir, 'gallery-20261227-0400.sqlite'));
        assert.equal(path.basename(newestCopy(dir)!.file), 'gallery-20261225-0413.sqlite');
        // a link to a real file is a copy (a backup tool may keep "latest" as a link)
        fs.symlinkSync(path.join(dir, 'gallery-20261223-0415.sqlite'), path.join(dir, 'gallery-20261228-0400.sqlite'));
        assert.equal(path.basename(newestCopy(dir)!.file), 'gallery-20261228-0400.sqlite');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

function testReadCopy(): void {
    const dir = tmpDir();
    try {
        const good = path.join(dir, 'good.sqlite');
        makeDb(good, 37);
        assert.deepEqual(readCopy(good), { sound: true, items: 37 });

        const empty = path.join(dir, 'empty.sqlite');
        makeDb(empty, 0);
        assert.deepEqual(readCopy(empty), { sound: true, items: 0 }, 'a sound database without items counts 0');

        // the live database runs in WAL mode: its copy must be readable without a helper file appearing beside it
        const wal = path.join(dir, 'wal copy #1?.sqlite'); // and a name with a space, # and ? must not confuse the address
        makeDb(wal, 5, true);
        fs.chmodSync(wal, 0o444);
        const before = fs.readdirSync(dir).sort();
        assert.deepEqual(readCopy(wal), { sound: true, items: 5 });
        assert.deepEqual(fs.readdirSync(dir).sort(), before, 'reading a copy writes nothing beside it');

        // bad path: no file
        const missing = readCopy(path.join(dir, 'missing.sqlite'));
        assert.equal(missing.sound, false);
        assert.match(missing.problem!, /cannot be read/);
        assert.equal(fs.existsSync(path.join(dir, 'missing.sqlite')), false, 'a missing copy is not created');

        // bad path: not a database at all
        const text = path.join(dir, 'text.sqlite');
        fs.writeFileSync(text, 'this is not a database\n'.repeat(100));
        assert.equal(readCopy(text).sound, false);

        // bad path: an empty file opens as an empty database, which has no items table
        const zero = path.join(dir, 'zero.sqlite');
        fs.writeFileSync(zero, '');
        assert.equal(readCopy(zero).sound, false);

        // bad path: a database without the items table (the wrong file was copied)
        const other = path.join(dir, 'other.sqlite');
        const db = new DatabaseSync(other);
        db.exec('CREATE TABLE something (id INTEGER)');
        db.close();
        const r = readCopy(other);
        assert.equal(r.sound, false);
        assert.match(r.problem!, /items/);

        // bad path: a copy cut off half way (a transfer that stopped)
        const cut = path.join(dir, 'cut.sqlite');
        makeDb(cut, 400);
        fs.truncateSync(cut, Math.floor(fs.statSync(cut).size / 2));
        assert.equal(readCopy(cut).sound, false, 'half a file is not a sound copy');

        // bad path: the file opens and the table can be counted, but an index no longer matches its table.
        // Only the integrity check sees this, a count alone would call the copy sound. The mismatch is made by
        // pointing the stored definition of the index at another column, which is what a half-written page looks like.
        const skew = path.join(dir, 'skew.sqlite');
        const sk = new DatabaseSync(skew);
        sk.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, title TEXT, other TEXT)');
        sk.exec("INSERT INTO items (title, other) VALUES ('a', 'x'), ('b', 'y'), ('c', 'z')");
        sk.exec('CREATE INDEX items_title ON items (title)');
        sk.exec('PRAGMA writable_schema = ON');
        sk.exec("UPDATE sqlite_schema SET sql = 'CREATE INDEX items_title ON items (other)' WHERE name = 'items_title'");
        sk.close();
        const skewed = readCopy(skew);
        assert.equal(skewed.sound, false, 'an index that does not match its table is damage');
        assert.match(skewed.problem!, /^integrity check: at least 3 problem\(s\), first: row 1 missing from index items_title$/);
        assert.equal(skewed.items, undefined, 'no count is given for a damaged copy');
        // the same damage with a single row gives exactly one problem line: one line that is not "ok" is still damage
        const skew1 = path.join(dir, 'skew1.sqlite');
        const s1 = new DatabaseSync(skew1);
        s1.exec('CREATE TABLE items (id INTEGER PRIMARY KEY, title TEXT, other TEXT)');
        s1.exec("INSERT INTO items (title, other) VALUES ('a', 'x')");
        s1.exec('CREATE INDEX items_title ON items (title)');
        s1.exec('PRAGMA writable_schema = ON');
        s1.exec("UPDATE sqlite_schema SET sql = 'CREATE INDEX items_title ON items (other)' WHERE name = 'items_title'");
        s1.close();
        const one = readCopy(skew1);
        assert.equal(one.sound, false);
        assert.match(one.problem!, /^integrity check: at least 1 problem\(s\), first: row 1 missing from index items_title$/);

        // bad path: a page in the middle overwritten (a damaged disk block)
        const hurt = path.join(dir, 'hurt.sqlite');
        makeDb(hurt, 400);
        const size = fs.statSync(hurt).size;
        const fd = fs.openSync(hurt, 'r+');
        fs.writeSync(fd, Buffer.alloc(4096, 0xff), 0, 4096, Math.floor(size / 2 / 4096) * 4096);
        fs.closeSync(fd);
        // bad path: a copy that lost its last 100 bytes (a transfer cut just before the end). SQLite's integrity
        // check calls this file "ok", because the missing bytes read as zeros; only the length gives it away
        const short = path.join(dir, 'short.sqlite');
        makeDb(short, 400);
        const full = fs.statSync(short).size;
        fs.truncateSync(short, full - 100);
        const sh = readCopy(short);
        assert.equal(sh.sound, false);
        assert.equal(sh.problem, `the file is ${full - 100} bytes, the database in it says ${full}`);
        // one byte too few and one byte too many are both wrong, the exact length is right
        fs.truncateSync(short, full - 1);
        assert.equal(readCopy(short).sound, false);
        const long = path.join(dir, 'long.sqlite');
        makeDb(long, 400);
        fs.appendFileSync(long, 'x');
        assert.equal(readCopy(long).sound, false, 'bytes after the end are not part of a sound copy');

        const h = readCopy(hurt);
        assert.equal(h.sound, false, 'an overwritten page fails the integrity check');
        assert.ok(h.problem && h.problem.length < 300, 'the problem line stays short');
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

function testCheckCopies(): void {
    const dir = tmpDir();
    try {
        // no folder, and a folder without copies
        assert.equal(checkCopies(path.join(dir, 'missing'), { now: NOW }).code, EXIT.none);
        const none = checkCopies(dir, { now: NOW });
        assert.equal(none.code, EXIT.none);
        assert.match(none.message, /^NO COPY/);
        fs.writeFileSync(path.join(dir, 'manual-20261225-0800.sqlite'), 'x');
        assert.equal(checkCopies(dir, { now: NOW }).code, EXIT.none, 'a hand-made copy is not a nightly copy');

        // last night's copy, 4 h 45 min old
        makeDb(path.join(dir, 'gallery-20261224-0414.sqlite'), 11);
        makeDb(path.join(dir, 'gallery-20261225-0415.sqlite'), 12);
        const ok = checkCopies(dir, { now: NOW, expectItems: 12 });
        assert.equal(ok.code, EXIT.ok);
        assert.equal(ok.items, 12);
        assert.equal(ok.ageHours, 4.8);
        assert.equal(path.basename(ok.file!), 'gallery-20261225-0415.sqlite');
        assert.match(ok.message, /^OK: gallery-20261225-0415\.sqlite, 4\.8 h old, integrity ok, 12 items as expected$/);
        // without an expected count it still passes, and says that nothing was compared
        const noCount = checkCopies(dir, { now: NOW });
        assert.equal(noCount.code, EXIT.ok);
        assert.match(noCount.message, /12 items \(no expected count given\)/);

        // bad path: one item too few and one too many
        for (const n of [11, 13]) {
            const c = checkCopies(dir, { now: NOW, expectItems: n });
            assert.equal(c.code, EXIT.bad);
            assert.match(c.message, new RegExp(`^COUNT DIFFERS: gallery-20261225-0415\\.sqlite \\(4\\.8 h old\\) holds 12 items, expected ${n}$`));
        }
        // 0 is a real expectation, not "no expectation"
        assert.equal(checkCopies(dir, { now: NOW, expectItems: 0 }).code, EXIT.bad);

        // the age limit: exactly at the limit passes, a tenth of an hour past it does not
        const taken = new Date(2026, 11, 25, 4, 15).getTime();
        const at = (hours: number): Date => new Date(taken + hours * 3_600_000);
        assert.equal(DEFAULT_MAX_AGE_HOURS, 26);
        assert.equal(checkCopies(dir, { now: at(26) }).code, EXIT.ok);
        const old = checkCopies(dir, { now: at(26.1) });
        assert.equal(old.code, EXIT.old);
        assert.match(old.message, /^OLD: the newest copy gallery-20261225-0415\.sqlite is 26\.1 h old \(limit 26 h\); it is sound, 12 items$/);
        assert.equal(checkCopies(dir, { now: at(2), maxAgeHours: 1 }).code, EXIT.old, 'the limit can be set');
        assert.equal(checkCopies(dir, { now: at(1), maxAgeHours: 1 }).code, EXIT.ok);
        // the limit is measured on the exact age, not on the rounded number that is printed: one minute past is old
        const minutePast = checkCopies(dir, { now: at(26 + 1 / 60) });
        assert.equal(minutePast.code, EXIT.old);
        assert.match(minutePast.message, /is 26 h old \(limit 26 h\)/);
        // an old copy with another count is reported as old: the stopped job is the news, and the count is named too
        const oldAndOff = checkCopies(dir, { now: at(100), expectItems: 99 });
        assert.equal(oldAndOff.code, EXIT.old);
        assert.match(oldAndOff.message, /^OLD: .* is 100 h old \(limit 26 h\); it is sound, 12 items \(expected 99\)$/);

        // bad path: a copy stamped ahead of the clock would stay the newest and hide a stopped job until that day
        assert.equal(checkCopies(dir, { now: at(-0.5) }).code, EXIT.ok, 'half an hour ahead is inside the slack for the repeated autumn hour');
        assert.equal(checkCopies(dir, { now: at(-1) }).code, EXIT.ok, 'exactly at the slack');
        const ahead = checkCopies(dir, { now: at(-2), expectItems: 12 });
        assert.equal(ahead.code, EXIT.bad);
        assert.match(ahead.message, /^FUTURE STAMP: the newest copy gallery-20261225-0415\.sqlite is stamped 2 h ahead of the clock; it is sound, 12 items$/);
        // bad path: a clock that gives no time at all must not pass as fresh
        assert.equal(checkCopies(dir, { now: new Date(Number.NaN) }).code, EXIT.bad);

        // bad path: the newest copy is damaged, although an older sound one exists: last night's copy is what is asked about
        fs.writeFileSync(path.join(dir, 'gallery-20261225-0416.sqlite'), 'not a database '.repeat(500));
        const bad = checkCopies(dir, { now: NOW, expectItems: 12 });
        assert.equal(bad.code, EXIT.bad);
        assert.match(bad.message, /^DAMAGED: gallery-20261225-0416\.sqlite /);
        assert.equal(bad.items, undefined);
        // every outcome is one line, also when SQLite's text or the folder's name has a line break in it
        const cutDir = path.join(dir, 'odd\nname');
        fs.mkdirSync(cutDir);
        assert.doesNotMatch(checkCopies(cutDir, { now: NOW }).message, /\n/);
        // two bytes changed in the header of a data page: SQLite answers "*** in database main ***" and the
        // problems on following lines, all in one text
        const torn = path.join(cutDir, 'gallery-20261225-0415.sqlite');
        makeDb(torn, 400);
        const fd = fs.openSync(torn, 'r+');
        fs.writeSync(fd, Buffer.from([0x0f, 0xff]), 0, 2, 4096 * 3 + 5);
        fs.closeSync(fd);
        assert.match(readCopy(torn).problem!, /\n/, 'this damage really gives a text of several lines');
        const cut = checkCopies(cutDir, { now: NOW });
        assert.equal(cut.code, EXIT.bad);
        assert.match(cut.message, /^DAMAGED: gallery-20261225-0415\.sqlite integrity check: at least 1 problem\(s\), first: \*\*\* in database main \*\*\* Tree /);
        assert.doesNotMatch(cut.message, /\n/);
        assert.doesNotMatch(checkCopies(path.join(dir, 'missing\nfolder'), { now: NOW }).message, /\n/);
        // control characters in a folder name (here an escape code) do not reach the printed line either
        const esc = path.join(dir, 'esc\u001b[31mred');
        fs.mkdirSync(esc);
        const escLine = checkCopies(esc, { now: NOW }).message;
        assert.doesNotMatch(escLine, /\p{Cc}/u);
        assert.match(escLine, /^NO COPY: no gallery-YYYYMMDD-HHMM\.sqlite in .*esc \[31mred$/);
        // bad path: a folder that may be listed but not looked into (mode r--): its entries cannot be judged, so the
        // answer is "cannot be read", not "holds no copy". Skipped for root, who may look anyway.
        if (process.getuid?.() !== 0) {
            const shut = path.join(dir, 'shut');
            fs.mkdirSync(shut);
            fs.writeFileSync(path.join(shut, 'gallery-20261225-0415.sqlite'), 'x');
            fs.chmodSync(shut, 0o400);
            try {
                const r = checkCopies(shut, { now: NOW });
                assert.equal(r.code, EXIT.none);
                assert.match(r.message, /^NO COPY: the folder cannot be read \(EACCES/);
            } finally {
                fs.chmodSync(shut, 0o700);
            }
        }
        // a long error text from SQLite is cut: the line stays short enough for a mail subject
        const noisy = path.join(dir, 'noisy');
        fs.mkdirSync(noisy);
        const nf = path.join(noisy, 'gallery-20261225-0415.sqlite');
        const ndb = new DatabaseSync(nf);
        ndb.exec('CREATE TABLE items (id INTEGER PRIMARY KEY)');
        ndb.exec('PRAGMA writable_schema = ON');
        // an opening quote that never closes: SQLite quotes the whole rest of the text back in its error
        ndb.exec(`UPDATE sqlite_schema SET sql = 'CREATE TABLE items (id "${'no sense '.repeat(400)}' WHERE name = 'items'`);
        ndb.close();
        const nr = checkCopies(noisy, { now: NOW });
        assert.equal(nr.code, EXIT.bad);
        assert.ok(nr.message.length < 250, `the line is ${nr.message.length} characters`);
        assert.match(nr.message, /^DAMAGED: gallery-20261225-0415\.sqlite cannot be read: /);
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

function testRun(): void {
    const dir = tmpDir();
    try {
        makeDb(path.join(dir, 'gallery-20261225-0415.sqlite'), 3);
        assert.equal(run([dir], NOW).code, EXIT.ok);
        assert.equal(run([dir, '--items', '3'], NOW).code, EXIT.ok);
        assert.equal(run(['--items', '3', dir], NOW).code, EXIT.ok, 'options may come first');
        assert.equal(run([dir, '--items', '4'], NOW).code, EXIT.bad);
        assert.equal(run([dir, '--max-age-hours', '4'], NOW).code, EXIT.old);
        assert.equal(run([dir, '--max-age-hours', '5'], NOW).code, EXIT.ok);
        // 0 is a valid expected count (a new, empty gallery), and it is compared like any other number
        const emptyDir = path.join(dir, 'empty');
        fs.mkdirSync(emptyDir);
        makeDb(path.join(emptyDir, 'gallery-20261225-0415.sqlite'), 0);
        assert.equal(run([emptyDir, '--items', '0'], NOW).code, EXIT.ok);
        assert.equal(run([emptyDir, '--items', '1'], NOW).code, EXIT.bad);
        // bad path: arguments that must not be guessed at
        for (const argv of [
            [],
            ['--items', '3'], // no folder
            [dir, dir],
            [dir, '--items'],
            [dir, '--items', 'many'],
            [dir, '--items', '-1'],
            [dir, '--items', '3.5'],
            [dir, '--items', '99999999999999999999'],
            [dir, '--max-age-hours'],
            [dir, '--max-age-hours', '0'],
            [dir, '--max-age-hours', '1h'],
            [dir, '--verbose'],
            ['--verbose'], // an unknown option alone must not be read as a folder named --verbose
            ['-h'], // nor a short one
            [dir, '--items', '3', '--items', '4'], // which of two counts is meant cannot be guessed
            [dir, '--max-age-hours', '5', '--max-age-hours', '50'],
        ]) {
            const r = run(argv, NOW);
            assert.equal(r.code, EXIT.usage, JSON.stringify(argv));
            assert.match(r.message, /; usage: restoreTest\.ts/);
            assert.doesNotMatch(r.message, /\n/, 'the usage text is one line too');
        }
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

/** The script as a job runs it: the exit code and the stream the line goes to. */
function testCommandLine(): void {
    const dir = tmpDir();
    const script = path.join(import.meta.dirname, 'restoreTest.ts');
    const node = (args: string[]) => spawnSync(process.execPath, ['--no-warnings=ExperimentalWarning', script, ...args], { encoding: 'utf-8' });
    try {
        const stamp = (d: Date): string => {
            const p = (n: number): string => String(n).padStart(2, '0');
            return `gallery-${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}.sqlite`;
        };
        const none = node([dir]);
        assert.equal(none.status, 2);
        assert.match(none.stderr, /^NO COPY/);
        assert.equal(none.stdout, '');

        makeDb(path.join(dir, stamp(new Date(Date.now() - 2 * 3_600_000))), 4);
        const ok = node([dir, '--items', '4']);
        assert.equal(ok.status, 0);
        assert.match(ok.stdout, /^OK: gallery-\d{8}-\d{4}\.sqlite, 2 h old, integrity ok, 4 items as expected\n$/);
        assert.equal(ok.stderr, '');
        assert.equal(node([dir, '--items', '5']).status, 1);
        assert.equal(node([dir, '--max-age-hours', '1']).status, 3);
        assert.equal(node([]).status, 64);
        // a shell reads the same code
        assert.throws(() => execFileSync(process.execPath, ['--no-warnings=ExperimentalWarning', script, dir, '--items', '5'], { stdio: 'pipe' }));
    } finally {
        fs.rmSync(dir, { recursive: true, force: true });
    }
}

function runAll(): void {
    testCopyTime();
    testNewestCopy();
    testReadCopy();
    testCheckCopies();
    testRun();
    testCommandLine();
    console.log('restoreTest tests passed');
}

runAll();
