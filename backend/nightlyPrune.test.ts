// The nightly job's clean-up of old database copies (deploy/nightly.sh): the 30 newest stay, older ones are deleted.
// The test runs the script's own clean-up line against a temporary folder, so a change to that line is tested as it is.
import assert from 'node:assert';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const script = readFileSync(new URL('../deploy/nightly.sh', import.meta.url), 'utf8');
const lines = script.split('\n').filter((l) => l.startsWith('ls -1r '));
// Exactly one line may list the copies: two would mean the test runs only half of the clean-up.
assert.strictEqual(lines.length, 1, 'nightly.sh has exactly one line that lists the database copies');
const pruneLine = lines[0]!;

/** A folder with `names` as files; the first name has the oldest file time (one minute between each). */
function folder(names: string[]): string {
    const dir = mkdtempSync(join(tmpdir(), 'nightly-prune-'));
    const start = Date.UTC(2026, 0, 1) / 1000;
    names.forEach((name, i) => {
        writeFileSync(join(dir, name), 'x');
        utimesSync(join(dir, name), start + i * 60, start + i * 60);
    });
    return dir;
}

function prune(dir: string): { status: number | null; left: string[] } {
    const r = spawnSync('sh', ['-c', pruneLine], { env: { ...process.env, B: dir }, encoding: 'utf8' });
    return { status: r.status, left: readdirSync(dir).sort() };
}

const copy = (i: number): string => `gallery-202601${String(i).padStart(2, '0')}-0413.sqlite`;

function run(): void {
    const dirs: string[] = [];
    try {
        // Good path: 33 copies, the 3 oldest are deleted, the 30 newest stay.
        const many = Array.from({ length: 33 }, (_, i) => copy(i + 1));
        let dir = folder(many);
        dirs.push(dir);
        let r = prune(dir);
        assert.strictEqual(r.status, 0);
        assert.deepStrictEqual(r.left, many.slice(3));

        // Boundary: 31 copies, exactly one (the oldest) goes.
        dir = folder(many.slice(0, 31));
        dirs.push(dir);
        assert.deepStrictEqual(prune(dir).left, many.slice(1, 31));

        // Boundary: exactly 30 copies, nothing is deleted.
        dir = folder(many.slice(0, 30));
        dirs.push(dir);
        assert.deepStrictEqual(prune(dir).left, many.slice(0, 30));

        // The name decides, not the file's time: the copies carry the database's own time (cp -p), so a copy can be
        // new and still have an old time. Here the newest name was written first, and it stays; the oldest name goes.
        const lateName = 'gallery-20260201-0413.sqlite';
        dir = folder([lateName, ...many.slice(0, 30)]);
        dirs.push(dir);
        assert.deepStrictEqual(prune(dir).left, [...many.slice(1, 30), lateName]);

        // Boundary: every copy has the same time (nights without a change to the database). The 30 newest names
        // stay, so the copy just made is never the one deleted.
        dir = folder(many);
        dirs.push(dir);
        for (const name of many) utimesSync(join(dir, name), 1767225600, 1767225600);
        assert.deepStrictEqual(prune(dir).left, many.slice(3));

        // Bad path: files that are not nightly copies are never touched, however old they are
        // (hand-made copies, also one that starts with "gallery-", dates one digit short, the folders of earlier
        // migrations, a name with a space, a hidden file).
        const others = ['manual-20261224-1445-pre-seo.sqlite', '.pruned-gallery-20261101-0413.sqlite', 'gallery-20260101-0413.sqlite.bak', 'gallery-20260101-0413.sqlite-wal', 'my gallery-copy.sqlite', 'gallery-pre-louie-owner-2026112810571.sqlite', 'gallery-2026010-0413.sqlite', 'gallery-20260101-041.sqlite', 'gallery-old copy.sqlite', 'pre-migration005'];
        dir = folder([...others, ...many]);
        dirs.push(dir);
        r = prune(dir);
        assert.deepStrictEqual(r.left, [...others, ...many.slice(3)].sort());

        // Bad path: no nightly copy in the folder. Nothing to list, nothing deleted, and the line does not stop the job (exit 0).
        dir = folder(['manual.sqlite']);
        dirs.push(dir);
        r = prune(dir);
        assert.strictEqual(r.status, 0);
        assert.deepStrictEqual(r.left, ['manual.sqlite']);

        // Bad path: the folder does not exist. The line still ends with 0 and nothing beside it is touched.
        const missing = spawnSync('sh', ['-c', pruneLine], { env: { ...process.env, B: join(dir, 'missing') }, encoding: 'utf8' });
        assert.strictEqual(missing.status, 0);
        assert.deepStrictEqual(readdirSync(dir), ['manual.sqlite']);

        // Old copies are deleted, not kept under a hidden name: the script never writes a ".pruned-" file.
        assert.ok(!script.includes('.pruned-'), 'nightly.sh renames nothing to .pruned-');
    } finally {
        for (const d of dirs) rmSync(d, { recursive: true, force: true });
    }
    console.log('nightlyPrune tests passed');
}

run();
