/**
 * Takes the GPS block out of a list of original pictures, and proves for every file that nothing else changed.
 * For originals that are already published (new uploads lose their GPS block in upload.ts). Run on the server
 * by hand, at low priority:
 *
 *   nice ionice -c3 node --no-warnings=ExperimentalWarning backend/cleanGps.ts <originals root> <list file> <save folder> [--check]
 *
 * The list file holds one path per line, relative to the originals root. Per file, in this order:
 *
 *   1. the file as it is goes to <save folder>/<same path>, and the saved copy is compared by checksum;
 *   2. a working copy in a new folder of its own beside the original loses its GPS block (exiftool -gps:all=,
 *      the command uploads use; nothing is encoded again);
 *   3. the working copy is compared with the original: no field named GPS left anywhere, everything in the
 *      file outside the EXIF block byte for byte the same (that is the picture), the EXIF block in the same
 *      place, every other field the same, the small picture inside the EXIF block the same;
 *   4. only then does the working copy take the original's place (one rename), with the original's file
 *      time, owner and rights, which are checked before the rename.
 *
 * A file that fails a step is left exactly as it was, and the run stops there: exit 1. A file without a GPS
 * field is passed over, so a second run changes nothing. `--check` only reports what a run would do.
 * The way back for a file is to copy it from the save folder (`cp -p`).
 *
 * Exit codes: 0 all files done or already clean, 1 a file failed (the run stopped) or exiftool cannot be run,
 * 64 wrong arguments.
 */
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileP = promisify(execFile);

export const EXIT = { ok: 0, failed: 1, usage: 64 } as const;

/**
 * The working copy stands in a folder with this prefix beside the original (same disk, so the last step is one
 * rename), under the original's own name (so exiftool treats it as the original). Only one run at a time:
 * a second run would remove the first one's folder. The folder is made new for
 * each file, so nothing that already stands there, a link least of all, is ever written to. exiftool's own
 * temporary file lands in it too. A folder left by a run that was killed is removed by the next run.
 */
export const WORK_PREFIX = '.gpsclean-tmp-';

const sha256 = (data: Buffer): string => crypto.createHash('sha256').update(data).digest('hex');

/**
 * A JPEG file split in two: its EXIF blocks, and everything else in the order it stands in the file (the
 * tables, the size, other blocks and the compressed picture itself). Throws when the file is not a JPEG
 * that can be walked to its picture data.
 */
export function splitJpeg(data: Buffer): { exif: Buffer[]; exifAt: number[]; rest: Buffer } {
    if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8) throw new Error('not a JPEG file');
    const exif: Buffer[] = [];
    const exifAt: number[] = []; // which block in the file each EXIF block is, counted from the start
    let blocks = 0;
    const rest: Buffer[] = [data.subarray(0, 2)];
    let at = 2;
    for (;;) {
        if (at + 4 > data.length) throw new Error('the JPEG ends before its picture data');
        if (data[at] !== 0xff) throw new Error(`no JPEG marker at byte ${at}`);
        const marker = data[at + 1]!;
        // Start of scan: from here to the end of the file is the compressed picture (and what may follow it)
        if (marker === 0xda) {
            rest.push(data.subarray(at));
            return { exif, exifAt, rest: Buffer.concat(rest) };
        }
        const length = data.readUInt16BE(at + 2);
        if (length < 2 || at + 2 + length > data.length) throw new Error(`a JPEG block at byte ${at} runs past the end of the file`);
        const block = data.subarray(at, at + 2 + length);
        const isExif = marker === 0xe1 && block.subarray(4, 10).toString('latin1') === 'Exif\0\0';
        (isExif ? exif : rest).push(block);
        if (isExif) exifAt.push(blocks);
        blocks++;
        at += 2 + length;
    }
}

/** What exiftool is asked, and what it answers: the default runs the real program. A test puts its own in. */
export type Exiftool = (args: string[]) => Promise<Buffer>;

/** Runs a program as exiftool. The name is a parameter so that a test can put a program of its own in its place. */
export const exiftoolProgram = (program: string): Exiftool => async (args) => {
    try {
        const { stdout } = await execFileP(program, args, { encoding: 'buffer', maxBuffer: 64 * 1024 * 1024 });
        return stdout;
    } catch (e) {
        // Node's own text begins with the whole command line; what exiftool said last is the reason
        const said = (e as { stderr?: Buffer }).stderr?.toString('utf8').trim().split('\n').pop();
        // what exiftool puts in quotes can be a field's value (a name, a serial number): that part is left out
        const masked = said?.replace(/'[^']*'|"[^"]*"/g, '(…)');
        throw new Error(masked ? `exiftool: ${masked}` : `exiftool could not be run (${(e as NodeJS.ErrnoException).code ?? 'error'})`);
    }
};

const realExiftool = exiftoolProgram('exiftool');

/** The fields that say where a block stands inside the file: they move up when the GPS block before them is gone. */
const POSITION_FIELDS = new Set(['ThumbnailOffset']);

/** A field that holds a position has GPS somewhere in its name ("GPSLatitude", "LocationCreatedGPSLatitude"). */
const IS_GPS = /gps/i;

const FIELD_LINE = /^\[([^\]]+)\]\s+(\S+)\s*:/;

/**
 * Every field of a file as exiftool lists it (group, name, raw value), without the ones that must or may
 * differ after the GPS block is gone: fields with GPS in their name and the values worked out from them, the file's own
 * size and dates, exiftool's version, and the position fields above. A warning from exiftool is a line like
 * any other, so a file that reads with a warning after the change, and without one before, differs.
 */
export async function otherFields(file: string, exiftool: Exiftool = realExiftool): Promise<string[]> {
    const out = (await exiftool(['-a', '-G1', '-s', '-n', file])).toString('utf8');
    return out.split('\n').filter((line) => {
        const m = FIELD_LINE.exec(line);
        if (!m) return line.trim() !== '';
        const [, group, name] = m as unknown as [string, string, string];
        if (group === 'System' || IS_GPS.test(name)) return false;
        if (group === 'ExifTool' && name === 'ExifToolVersion') return false;
        return !POSITION_FIELDS.has(name);
    });
}

/**
 * The fields with GPS in their name in a file, as "group:name", wherever they stand (the EXIF GPS block, XMP, maker notes);
 * empty when it has none. Values that exiftool only works out from other fields (group Composite) are not
 * fields of the file.
 */
export async function gpsFields(file: string, exiftool: Exiftool = realExiftool): Promise<string[]> {
    const out = (await exiftool(['-a', '-G1', '-s', '-n', file])).toString('utf8');
    const found: string[] = [];
    for (const line of out.split('\n')) {
        const m = FIELD_LINE.exec(line);
        if (m && m[1] !== 'Composite' && IS_GPS.test(m[2]!)) found.push(`${m[1]}:${m[2]}`);
    }
    return found;
}

/** Why the cleaned copy is not the original minus its GPS block; null when it is. */
export async function difference(original: string, cleaned: string, exiftool: Exiftool = realExiftool): Promise<string | null> {
    const left = await gpsFields(cleaned, exiftool);
    // The field names only, never a value. A GPS field outside the EXIF block is not removed by the command
    // used here: such a file fails, so that a person decides, and is never called clean.
    if (left.length > 0) return `${left.length} GPS field(s) are still there (${[...new Set(left.map((f) => f.split(':')[0]))].join(', ')})`;
    let before: ReturnType<typeof splitJpeg>;
    let after: ReturnType<typeof splitJpeg>;
    try {
        before = splitJpeg(fs.readFileSync(original));
        after = splitJpeg(fs.readFileSync(cleaned));
    } catch (e) {
        return e instanceof Error ? e.message : String(e);
    }
    if (!before.rest.equals(after.rest)) return 'the picture data differs';
    if (before.exif.length !== after.exif.length) return `the file had ${before.exif.length} EXIF block(s) and now has ${after.exif.length}`;
    if (before.exifAt.join() !== after.exifAt.join()) return 'the EXIF block stands in another place in the file';
    const fieldsBefore = await otherFields(original, exiftool);
    const fieldsAfter = await otherFields(cleaned, exiftool);
    if (fieldsBefore.length === 0) return 'the original has no fields to compare';
    if (fieldsBefore.join('\n') !== fieldsAfter.join('\n')) {
        // the numbers only: a field's value can be a name or a serial number, which does not belong in a log
        return `other fields differ (${fieldsBefore.length} lines before, ${fieldsAfter.length} after)`;
    }
    const thumbBefore = sha256(await exiftool(['-b', '-ThumbnailImage', original]));
    const thumbAfter = sha256(await exiftool(['-b', '-ThumbnailImage', cleaned]));
    if (thumbBefore !== thumbAfter) return 'the small picture inside the EXIF block differs';
    return null;
}

export type FileResult = 'cleaned' | 'clean already' | 'would clean';

/** A listed path as a real file under the root, or the reason it is not taken. */
export function listedFile(root: string, rel: string): { file: string } | { problem: string } {
    if (rel === '' || path.isAbsolute(rel) || rel.includes('\0') || rel.split(/[\\/]/).includes('..')) return { problem: 'not a path below the originals root' };
    const file = path.join(root, rel);
    let stat: fs.Stats;
    try {
        stat = fs.lstatSync(file);
    } catch {
        return { problem: 'no such file' };
    }
    // a link is never followed: the published tree is links, and the file to change is the original itself
    if (!stat.isFile()) return { problem: 'not a regular file' };
    const realRoot = fs.realpathSync(root);
    const real = fs.realpathSync(file);
    if (real !== path.join(realRoot, path.relative(root, file))) return { problem: 'reached through a link' };
    return { file };
}

/** Writes a file's bytes to the disk for good: a power cut after this cannot leave it half written. */
function sync(file: string): void {
    const fd = fs.openSync(file, 'r');
    try {
        fs.fsyncSync(fd);
    } finally {
        fs.closeSync(fd);
    }
}

/**
 * Gives `to` the owner, rights and file time of `from` (to the nanosecond: `touch -r`, since Node sets times
 * in milliseconds), and then looks: throws when one of them is not the same afterwards.
 */
async function dressLike(from: fs.BigIntStats, fromFile: string, to: string): Promise<void> {
    try {
        fs.chownSync(to, Number(from.uid), Number(from.gid));
    } catch {
        // only root may give a file away; whether the owner is right is looked at below
    }
    fs.chmodSync(to, Number(from.mode & 0o7777n));
    await execFileP('touch', ['-r', fromFile, to]);
    const now = fs.lstatSync(to, { bigint: true });
    if (!now.isFile()) throw new Error('the copy is not a regular file');
    if (now.uid !== from.uid || now.gid !== from.gid) throw new Error('the owner cannot be kept (run it as root, or as the owner of the files)');
    if ((now.mode & 0o7777n) !== (from.mode & 0o7777n)) throw new Error('the rights cannot be kept');
    if (now.mtimeNs !== from.mtimeNs) throw new Error('the file time cannot be kept');
}

/** Removes a working folder; a fault here is never worth more than the result of the file itself. */
function removeQuietly(workDir: string): void {
    try {
        fs.rmSync(workDir, { recursive: true, force: true });
    } catch {
        // left for the next run
    }
}

/**
 * Removes working folders left in an album folder by a run that was killed: real folders only, named exactly
 * as `mkdtemp` names them (the prefix and six characters). Anything else with a similar name is not ours.
 */
function removeLeftovers(dir: string): void {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        if (entry.isDirectory() && entry.name.startsWith(WORK_PREFIX) && /^[A-Za-z0-9]{6}$/.test(entry.name.slice(WORK_PREFIX.length))) removeQuietly(path.join(dir, entry.name));
    }
}

/**
 * One file through the four steps in the header. Throws with the reason when a step fails; the original is
 * then untouched and no working folder is left beside it.
 */
export async function cleanFile(root: string, rel: string, saveDir: string, opts: { check?: boolean; exiftool?: Exiftool } = {}): Promise<FileResult> {
    const exiftool = opts.exiftool ?? realExiftool;
    const listed = listedFile(root, rel);
    if ('problem' in listed) throw new Error(listed.problem);
    const { file } = listed;
    const dir = path.dirname(file);
    if (!opts.check) removeLeftovers(dir);
    if ((await gpsFields(file, exiftool)).length === 0) return 'clean already';
    const stat = fs.lstatSync(file, { bigint: true });
    // A file with a second name would keep its old content, GPS and all, under that other name after the rename.
    if (stat.nlink > 1n) throw new Error('the file has a second name (a hard link)');
    if (opts.check) return 'would clean';
    const original = fs.readFileSync(file);
    const saved = path.join(saveDir, rel);
    // An older saved copy is the file from before an earlier run and is never written over: if it differs
    // from the file now, something else changed the file in between, and a person has to look.
    // The folder the copy goes in must be the one its path says, with no link on the way: through a link the
    // "saved copy" could be the original itself, and then nothing would be saved at all.
    fs.mkdirSync(path.dirname(saved), { recursive: true });
    if (fs.realpathSync(path.dirname(saved)) !== path.join(fs.realpathSync(saveDir), path.dirname(rel))) throw new Error('a link stands in the save folder');
    const there = fs.lstatSync(saved, { throwIfNoEntry: false });
    if (there) {
        if (!there.isFile()) throw new Error('the place of the saved copy is taken by something that is not a file');
        if (sha256(fs.readFileSync(saved)) !== sha256(original)) throw new Error('a saved copy from an earlier run differs from the file as it is now');
        // Its owner, rights and time are left alone: a copy this script saved got the right ones before it got
        // its name, and the file now may have lost its own (put back by hand without `cp -p`).
    } else {
        // Written under another name first, so that a run killed here leaves no half copy that looks like a saved one.
        const part = saved + '.part';
        fs.rmSync(part, { force: true });
        fs.writeFileSync(part, original, { flag: 'wx' });
        sync(part);
        if (sha256(fs.readFileSync(part)) !== sha256(original)) throw new Error('the saved copy is not the same as the file');
        await dressLike(stat, file, part); // so that the way back, `cp -p` from the save folder, gives the file back whole
        fs.renameSync(part, saved);
        sync(path.dirname(saved));
    }

    const workDir = fs.mkdtempSync(path.join(dir, WORK_PREFIX));
    try {
        const work = path.join(workDir, path.basename(file));
        fs.writeFileSync(work, original, { flag: 'wx' });
        await exiftool(['-gps:all=', '-overwrite_original', '-P', '-q', work]);
        // The original must still be what was saved, before it is compared with and after: something else that
        // writes to it during the run would make the comparison mean nothing, or be lost in the rename.
        const unchanged = (): void => {
            if (sha256(fs.readFileSync(file)) !== sha256(original)) throw new Error('the file changed during the run');
        };
        unchanged();
        const why = await difference(file, work, exiftool);
        if (why) throw new Error(why);
        unchanged();
        sync(work);
        await dressLike(stat, file, work);
        fs.renameSync(work, file);
    } catch (e) {
        removeQuietly(workDir);
        throw e;
    }
    // From here the file is cleaned, and saying anything else would be wrong: what is left is tidying, and a
    // fault in it must not turn into "failed, the file is as it was". The next run removes a folder left here.
    removeQuietly(workDir);
    try {
        sync(dir);
    } catch {
        // the rename is done; only its hold against a power cut in the next seconds is weaker
    }
    return 'cleaned';
}

export interface RunResult {
    code: number;
    lines: string[];
}

/** The folder itself when it exists, else its nearest parent that does, with every link in it followed, plus the rest. */
function realPlace(p: string): string {
    let at = path.resolve(p);
    const rest: string[] = [];
    for (;;) {
        try {
            return path.join(fs.realpathSync(at), ...rest);
        } catch {
            const up = path.dirname(at);
            if (up === at) return path.resolve(p);
            rest.unshift(path.basename(at));
            at = up;
        }
    }
}

/**
 * The command line as a function. Never throws (unless `say` does). Each line is handed to `say` as soon as it is known, so a
 * run that is killed has shown how far it came.
 */
export async function run(argv: string[], exiftool: Exiftool = realExiftool, say: (line: string) => void = () => {}): Promise<RunResult> {
    const usage = (why: string): RunResult => ({ code: EXIT.usage, lines: [`${why}; usage: cleanGps.ts <originals root> <list file> <save folder> [--check]`] });
    const check = argv.includes('--check');
    const args = argv.filter((a) => a !== '--check');
    const unknown = args.find((a) => a.startsWith('-'));
    if (unknown) return usage(`unknown option ${unknown}`);
    if (args.length !== 3) return usage('three paths are needed');
    if (args.some((a) => a === '')) return usage('a path is empty'); // an unset variable in the command line, not a wish for the current folder
    const [root, listFile, saveDir] = args as [string, string, string];
    let rels: string[];
    try {
        if (!fs.statSync(root).isDirectory()) return usage('the originals root is not a folder');
        rels = fs.readFileSync(listFile, 'utf8').split('\n').map((l) => l.replace(/\r$/, '')).filter((l) => l !== '');
    } catch (e) {
        return usage(`cannot read the root or the list (${(e as NodeJS.ErrnoException).code ?? 'error'})`);
    }
    if (rels.length === 0) return usage('the list is empty');
    if (new Set(rels).size !== rels.length) return usage('a file is listed twice');
    // old files must not land among the originals, also not through a link or a name like "..saved"
    const inside = path.relative(fs.realpathSync(root), realPlace(saveDir));
    if (inside === '' || (inside !== '..' && !inside.startsWith('..' + path.sep) && !path.isAbsolute(inside))) return usage('the save folder must be outside the originals root');
    // nor around them: with the root's parent as save folder, a listed "originals/x.jpg" would be saved onto an original
    const around = path.relative(realPlace(saveDir), fs.realpathSync(root));
    if (around !== '..' && !around.startsWith('..' + path.sep) && !path.isAbsolute(around)) return usage('the originals root must be outside the save folder');
    // A save folder from an earlier run is used again, but only if nothing in it is a link: see cleanFile.
    try {
        if (fs.lstatSync(path.resolve(saveDir), { throwIfNoEntry: false })?.isSymbolicLink()) return usage('the save folder is a link');
        if (fs.existsSync(saveDir) && fs.readdirSync(saveDir, { recursive: true, withFileTypes: true }).some((e) => e.isSymbolicLink())) return usage('the save folder holds a link');
    } catch (e) {
        return usage(`cannot read the save folder (${(e as NodeJS.ErrnoException).code ?? 'error'})`);
    }
    try {
        await exiftool(['-ver']);
    } catch {
        // never the re-encoding that uploads fall back on: an original is changed by exiftool or not at all
        return { code: EXIT.failed, lines: ['FAILED: exiftool cannot be run; nothing was changed'] };
    }

    const lines: string[] = [];
    const tell = (line: string): void => {
        lines.push(line);
        say(line);
    };
    const count = { cleaned: 0, 'clean already': 0, 'would clean': 0 };
    for (const rel of rels) {
        const shown = JSON.stringify(rel);
        try {
            const result = await cleanFile(root, rel, saveDir, { check, exiftool });
            count[result]++;
            tell(`${result}: ${shown}`);
        } catch (e) {
            const why = (e instanceof Error ? e.message : String(e)).replace(/[\s\p{Cc}]+/gu, ' ').slice(0, 200);
            tell(`FAILED: ${shown}: ${why}`);
            tell(`STOPPED after ${count.cleaned} cleaned, ${count['clean already']} clean already; the failed file and the ${rels.length - rels.indexOf(rel) - 1} after it are as they were`);
            return { code: EXIT.failed, lines };
        }
    }
    tell(check
        ? `CHECK: ${count['would clean']} would be cleaned, ${count['clean already']} clean already, of ${rels.length}; nothing was changed`
        : `DONE: ${count.cleaned} cleaned, ${count['clean already']} clean already, of ${rels.length}; old files in ${saveDir}`);
    return { code: EXIT.ok, lines };
}

if (import.meta.main) {
    const said: string[] = [];
    const result = await run(process.argv.slice(2), realExiftool, (line) => {
        said.push(line);
        (/^(FAILED|STOPPED)/.test(line) ? console.error : console.log)(line);
    });
    for (const line of result.lines) if (!said.includes(line)) console.error(line);
    process.exitCode = result.code;
}
