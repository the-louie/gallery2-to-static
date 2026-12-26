/**
 * Tests for cleanGps.ts, which takes the GPS block out of published originals.
 * exiftool is not installed where these tests run, so a stand-in answers for it: it keeps a file's fields as
 * text lines inside a real JPEG EXIF block, and can be told to misbehave the ways the real program could
 * (encode the picture again, leave a field, lose another field, fail). The real program is tried on copies
 * of the real files on the server, see the sprint notes; every file here is made up.
 */
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cleanFile, difference, exiftoolProgram, EXIT, gpsFields, listedFile, otherFields, run, splitJpeg, WORK_PREFIX } from './cleanGps.ts';
import type { Exiftool } from './cleanGps.ts';

const block = (marker: number, payload: Buffer): Buffer => {
    const head = Buffer.alloc(4);
    head[0] = 0xff;
    head[1] = marker;
    head.writeUInt16BE(payload.length + 2, 2);
    return Buffer.concat([head, payload]);
};
const SOI = Buffer.from([0xff, 0xd8]);
const exifBlock = (fields: string[]): Buffer => block(0xe1, Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), Buffer.from(fields.join('\n'), 'utf8')]));
/** The picture part of a made-up JPEG: a table block, then the scan with its data to the end of the file. */
const picture = (seed: string): Buffer => Buffer.concat([block(0xdb, Buffer.from(`table ${seed}`)), Buffer.from([0xff, 0xda, 0x00, 0x02]), Buffer.from(`compressed picture ${seed}`.repeat(50)), Buffer.from([0xff, 0xd9])]);

const FIELDS = ['IFD0:Make=Tillverkare', 'ExifIFD:SerialNumber=12345', 'IFD0:Artist=Nomen Nescio', 'IFD1:ThumbnailOffset=5188', 'IFD1:Thumb=small picture', 'GPS:GPSVersionID=2 2 0 0', 'GPS:GPSLatitude=0', 'GPS:GPSLongitude=0'];
const jpeg = (fields: string[] | null, seed = 'a'): Buffer => Buffer.concat([SOI, ...(fields ? [exifBlock(fields)] : []), picture(seed)]);

const readFields = (file: string): string[] => {
    const { exif } = splitJpeg(fs.readFileSync(file));
    return exif.flatMap((b) => b.subarray(10).toString('utf8').split('\n')).filter((l) => l !== '');
};

type Fault = 'warn' | 'moveExif' | 'touchLate' | 'reencode' | 'keepGps' | 'loseField' | 'changeThumb' | 'dropExif' | 'throwOnStrip' | 'addField' | 'touchOriginal';
/** A stand-in for exiftool with the four calls cleanGps makes. `calls` records what it was asked. */
function fakeExiftool(fault?: Fault, calls: string[][] = []): Exiftool {
    return async (args) => {
        calls.push(args);
        const file = args[args.length - 1]!;
        if (args[0] === '-ver') return Buffer.from('13.25\n');
        if (args.includes('-gps:all=')) {
            if (fault === 'throwOnStrip') throw new Error('exiftool: Error: Not a valid JPG\nsecond line');
            const all = readFields(file);
            let kept = fault === 'keepGps' ? all.filter((l) => l !== 'GPS:GPSLatitude=0') : all.filter((l) => !l.startsWith('GPS:'));
            kept = kept.map((l) => (l === 'IFD1:ThumbnailOffset=5188' ? 'IFD1:ThumbnailOffset=5024' : l));
            if (fault === 'loseField') kept = kept.filter((l) => !l.startsWith('ExifIFD:SerialNumber'));
            if (fault === 'addField') kept.push('IFD0:Software=stand-in');
            if (fault === 'changeThumb') kept = kept.map((l) => (l.startsWith('IFD1:Thumb=') ? 'IFD1:Thumb=other picture' : l));
            const { rest } = splitJpeg(fs.readFileSync(file));
            const pic = fault === 'reencode' ? picture('encoded again') : rest.subarray(2);
            if (fault === 'warn') kept.push('ExifTool:Warning=Bad MakerNotes directory');
            // real exiftool writes a new file beside the one it changes and renames it over; so does this one
            const out = fault === 'moveExif'
                ? Buffer.concat([SOI, pic.subarray(0, 2 + pic.readUInt16BE(2)), exifBlock(kept), pic.subarray(2 + pic.readUInt16BE(2))])
                : Buffer.concat([SOI, ...(fault === 'dropExif' ? [] : [exifBlock(kept)]), pic]);
            fs.writeFileSync(file + '_exiftool_tmp', out);
            fs.renameSync(file + '_exiftool_tmp', file);
            if (fault === 'touchOriginal') fs.appendFileSync(path.join(path.dirname(path.dirname(file)), path.basename(file)), 'x');
            return Buffer.alloc(0);
        }
        if (args.includes('-ThumbnailImage') && fault === 'touchLate' && !path.basename(path.dirname(file)).startsWith(WORK_PREFIX)) fs.appendFileSync(file, 'x');
        if (args.includes('-ThumbnailImage')) return Buffer.from(readFields(file).find((l) => l.startsWith('IFD1:Thumb='))?.slice(11) ?? '');
        // the listing: "[Group]  Name  : value", as exiftool -a -G1 -s -n prints it
        const lines = [`[ExifTool]      ExifToolVersion                 : 13.25`, `[System]        FileSize                        : ${fs.statSync(file).size}`];
        for (const l of readFields(file)) {
            if (l.startsWith('IFD1:Thumb=')) continue;
            const [, group, name, value] = /^([^:]+):([^=]+)=(.*)$/.exec(l)!;
            lines.push(`[${group}]`.padEnd(16) + name!.padEnd(32) + `: ${value}`);
        }
        if (readFields(file).some((l) => l.startsWith('GPS:GPSLatitude'))) lines.push('[Composite]     GPSPosition                     : 0 0');
        return Buffer.from(lines.join('\n') + '\n');
    };
}

function tmpDir(): string {
    return fs.mkdtempSync(path.join(os.tmpdir(), 'clean-gps-test-'));
}
/** A root with one original in an album folder, an empty save folder beside it. */
function setUp(fields: string[] | null = FIELDS): { dir: string; root: string; save: string; rel: string; file: string; before: Buffer } {
    const dir = tmpDir();
    const root = path.join(dir, 'originals');
    const rel = 'album/sub/Foto 0003.jpg';
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const before = jpeg(fields);
    fs.writeFileSync(file, before, { mode: 0o644 });
    fs.utimesSync(file, new Date(2010, 5, 24, 18, 3, 25), new Date(2010, 5, 24, 18, 3, 25));
    return { dir, root, save: path.join(dir, 'saved'), rel, file, before };
}
const leftovers = (root: string): string[] => fs.readdirSync(root, { recursive: true }).map(String).filter((n) => path.basename(n).startsWith(WORK_PREFIX) || n.endsWith('_exiftool_tmp'));

function testSplitJpeg(): void {
    const data = jpeg(FIELDS);
    const { exif, rest } = splitJpeg(data);
    assert.equal(exif.length, 1);
    assert.deepEqual(rest, Buffer.concat([SOI, picture('a')]), 'everything but the EXIF block, in file order');
    assert.equal(splitJpeg(jpeg(null)).exif.length, 0, 'a JPEG without EXIF is fine');
    // an APP1 block that is not EXIF (XMP uses the same marker) belongs to the rest: it must not change either
    const xmp = block(0xe1, Buffer.from('http://ns.adobe.com/xap/1.0/\0<x/>'));
    const withXmp = Buffer.concat([SOI, exifBlock(FIELDS), xmp, picture('a')]);
    assert.equal(splitJpeg(withXmp).exif.length, 1);
    assert.ok(splitJpeg(withXmp).rest.includes(xmp));
    // one changed byte in the compressed data, and one in a table, are both seen
    for (const at of [data.length - 10, data.indexOf('table')]) {
        const other = Buffer.from(data);
        other[at]! ^= 1;
        assert.equal(splitJpeg(other).rest.equals(rest), false);
    }
    // bad path: not a JPEG, cut before the picture, a block longer than the file, a block shorter than its own length field
    assert.throws(() => splitJpeg(Buffer.from('GIF89a')), /not a JPEG/);
    assert.throws(() => splitJpeg(Buffer.alloc(0)), /not a JPEG/);
    assert.throws(() => splitJpeg(Buffer.concat([Buffer.from([0xff, 0xe1]), picture('a')])), /not a JPEG/, 'the second byte of the start marker counts too');
    assert.throws(() => splitJpeg(Buffer.concat([SOI, exifBlock(FIELDS)])), /ends before its picture data/);
    assert.throws(() => splitJpeg(Buffer.concat([SOI, Buffer.from([0xff, 0xe1, 0xff, 0xff, 1, 2, 3])])), /runs past the end/);
    assert.throws(() => splitJpeg(Buffer.concat([SOI, Buffer.from([0xff, 0xe1, 0x00, 0x01]), picture('a')])), /runs past the end/);
    assert.throws(() => splitJpeg(Buffer.concat([SOI, Buffer.from([0x00, 0xe1, 0x00, 0x02]), picture('a')])), /no JPEG marker at byte 2/);
}

async function testFieldLists(): Promise<void> {
    const { file } = setUp();
    assert.deepEqual(await gpsFields(file, fakeExiftool()), ['GPS:GPSVersionID', 'GPS:GPSLatitude', 'GPS:GPSLongitude'], 'the worked-out Composite position is no field of the file');
    // a position can also stand outside the EXIF GPS block; it is a GPS field all the same
    const xmp = setUp(['IFD0:Make=X', 'XMP-exif:GPSLatitude=0']);
    assert.deepEqual(await gpsFields(xmp.file, fakeExiftool()), ['XMP-exif:GPSLatitude']);
    const others = await otherFields(file, fakeExiftool());
    // serial number and name are compared (they must stay); GPS, the worked-out position, file size, version and block positions are not
    assert.equal(others.length, 3);
    assert.ok(others.some((l) => /SerialNumber\s+: 12345/.test(l)));
    assert.ok(others.some((l) => /Artist\s+: Nomen Nescio/.test(l)));
    assert.ok(!others.some((l) => /GPS|FileSize|ExifToolVersion|ThumbnailOffset/.test(l)));
    // only the one known position field is left out: another field that happens to end in "Offset" is compared
    const zone = setUp(['IFD0:Make=X', 'ExifIFD:TimeZoneOffset=1', 'ExifTool:Warning=odd']);
    const zoneFields = await otherFields(zone.file, fakeExiftool());
    assert.ok(zoneFields.some((l) => /TimeZoneOffset\s+: 1/.test(l)));
    assert.ok(zoneFields.some((l) => /^\[ExifTool\]\s+Warning/.test(l)), 'a warning from exiftool is compared too');
    // a line that is no field (a warning from exiftool) is kept, so that it must be the same on both sides
    const warn: Exiftool = async () => Buffer.from('Warning: bad maker notes\n[IFD0]          Make                            : X\n\n');
    assert.deepEqual(await otherFields(file, warn), ['Warning: bad maker notes', '[IFD0]          Make                            : X']);
    const { file: plain } = setUp(null);
    assert.deepEqual(await gpsFields(plain, fakeExiftool()), []);
}

async function testDifference(): Promise<void> {
    const expected: Array<[Fault | undefined, RegExp | null]> = [
        [undefined, null],
        ['keepGps', /^2 GPS field\(s\) are still there \(GPS\)$/],
        ['moveExif', /^the EXIF block stands in another place in the file$/],
        ['warn', /^other fields differ \(3 lines before, 4 after\)$/],
        ['reencode', /^the picture data differs$/],
        ['dropExif', /^the file had 1 EXIF block\(s\) and now has 0$/],
        ['loseField', /^other fields differ \(3 lines before, 2 after\)$/],
        ['addField', /^other fields differ \(3 lines before, 4 after\)$/],
        ['changeThumb', /^the small picture inside the EXIF block differs$/],
    ];
    for (const [fault, want] of expected) {
        const { file, dir } = setUp();
        const cleaned = path.join(dir, 'cleaned.jpg');
        fs.copyFileSync(file, cleaned);
        const tool = fakeExiftool(fault);
        await tool(['-gps:all=', cleaned]);
        assert.deepEqual(fs.readFileSync(file), jpeg(FIELDS), 'the stand-in changed the copy only');
        const why = await difference(file, cleaned, tool);
        if (want === null) assert.equal(why, null);
        else assert.match(why ?? '', want, String(fault));
        // no field value (a name, a serial number) is ever in the reason
        assert.doesNotMatch(why ?? '', /12345|Nomen/);
    }
    // bad path: the cleaned file is no JPEG any more
    const { file, dir } = setUp();
    const broken = path.join(dir, 'broken.jpg');
    fs.writeFileSync(broken, 'not a picture');
    const noGps: Exiftool = async () => Buffer.alloc(0);
    assert.equal(await difference(file, broken, noGps), 'not a JPEG file');
    // bad path: exiftool lists nothing at all for the original: an empty comparison proves nothing
    const same = path.join(dir, 'same.jpg');
    fs.copyFileSync(file, same);
    assert.equal(await difference(file, same, noGps), 'the original has no fields to compare');
}

function testListedFile(): void {
    const { root, rel, file, dir } = setUp();
    assert.deepEqual(listedFile(root, rel), { file });
    for (const bad of ['', '/etc/passwd', '../outside.jpg', 'album/../../outside.jpg', 'album\\..\\x.jpg', 'a\0b.jpg', path.join(root, rel)]) {
        assert.deepEqual(listedFile(root, bad), { problem: 'not a path below the originals root' }, JSON.stringify(bad));
    }
    assert.deepEqual(listedFile(root, 'album/sub/none.jpg'), { problem: 'no such file' });
    assert.deepEqual(listedFile(root, 'album/sub'), { problem: 'not a regular file' });
    // a link to the file (the published tree is made of these) is not the original
    fs.symlinkSync(file, path.join(root, 'album', 'link.jpg'));
    assert.deepEqual(listedFile(root, 'album/link.jpg'), { problem: 'not a regular file' });
    // a folder that is a link out of the root: the file under it is real, but not below the root
    const outside = path.join(dir, 'outside');
    fs.mkdirSync(outside);
    fs.writeFileSync(path.join(outside, 'x.jpg'), jpeg(FIELDS));
    fs.symlinkSync(outside, path.join(root, 'linked'));
    assert.deepEqual(listedFile(root, 'linked/x.jpg'), { problem: 'reached through a link' });
    // the root itself may be given through a link
    fs.symlinkSync(root, path.join(dir, 'root-link'));
    assert.deepEqual(listedFile(path.join(dir, 'root-link'), rel), { file: path.join(dir, 'root-link', rel) });
}

async function testCleanFile(): Promise<void> {
    // good path: cleaned, old file saved with its time, picture and other fields as they were, time and mode kept
    {
        const { root, save, rel, file, before } = setUp();
        const calls: string[][] = [];
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool(undefined, calls) }), 'cleaned');
        const after = fs.readFileSync(file);
        assert.deepEqual(fs.readFileSync(path.join(save, rel)), before, 'the saved copy is the old file');
        assert.equal(fs.statSync(path.join(save, rel)).mtimeMs, new Date(2010, 5, 24, 18, 3, 25).getTime());
        assert.deepEqual(splitJpeg(after).rest, splitJpeg(before).rest);
        assert.deepEqual(readFields(file), ['IFD0:Make=Tillverkare', 'ExifIFD:SerialNumber=12345', 'IFD0:Artist=Nomen Nescio', 'IFD1:ThumbnailOffset=5024', 'IFD1:Thumb=small picture']);
        assert.equal(fs.statSync(file).mtimeMs, new Date(2010, 5, 24, 18, 3, 25).getTime(), 'the file time is kept');
        assert.equal(fs.statSync(file).mode & 0o777, 0o644);
        assert.deepEqual(leftovers(root), []);
        // exiftool was given the working copy to change, never the original
        const strip = calls.find((c) => c.includes('-gps:all='))!;
        assert.deepEqual(strip.slice(0, 4), ['-gps:all=', '-overwrite_original', '-P', '-q']);
        assert.equal(path.basename(strip[4]!), 'Foto 0003.jpg', 'under its own name, so exiftool sees a .jpg');
        assert.ok(path.basename(path.dirname(strip[4]!)).startsWith(WORK_PREFIX));
        assert.equal(path.dirname(path.dirname(strip[4]!)), path.dirname(file), 'beside the original: the same disk, so the last step is one rename');
        // a second run changes nothing and saves nothing new
        const cleanedOnce = fs.readFileSync(file);
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'clean already');
        assert.deepEqual(fs.readFileSync(file), cleanedOnce);
        assert.deepEqual(fs.readFileSync(path.join(save, rel)), before);
    }
    // --check reports and touches nothing: no save folder, same bytes
    {
        const { root, save, rel, file, before } = setUp();
        assert.equal(await cleanFile(root, rel, save, { check: true, exiftool: fakeExiftool() }), 'would clean');
        assert.deepEqual(fs.readFileSync(file), before);
        assert.equal(fs.existsSync(save), false);
        const plain = setUp(null);
        assert.equal(await cleanFile(plain.root, plain.rel, plain.save, { exiftool: fakeExiftool() }), 'clean already');
        assert.equal(fs.existsSync(plain.save), false, 'nothing is saved for a file that is not changed');
    }
    // bad path: every way the cleaned copy can be wrong leaves the original byte for byte as it was, with its
    // time, and no working copy beside it
    const faults: Array<[Fault, RegExp]> = [
        ['keepGps', /GPS field\(s\) are still there/], ['reencode', /picture data differs/], ['loseField', /other fields differ/], ['addField', /other fields differ/],
        ['changeThumb', /small picture/], ['dropExif', /EXIF block/], ['throwOnStrip', /Not a valid JPG/], ['touchOriginal', /the file changed during the run/],
        ['moveExif', /another place/], ['warn', /other fields differ/],
        ['touchLate', /the file changed during the run/], // written to after the comparison began: the rename would lose that write
    ];
    for (const [fault, want] of faults) {
        const { root, save, rel, file, before } = setUp();
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool(fault) }), want, fault);
        if (fault !== 'touchOriginal' && fault !== 'touchLate') {
            assert.deepEqual(fs.readFileSync(file), before, fault);
            assert.equal(fs.statSync(file).mtimeMs, new Date(2010, 5, 24, 18, 3, 25).getTime(), fault);
        }
        assert.deepEqual(leftovers(root), [], fault);
        assert.deepEqual(fs.readFileSync(path.join(save, rel)), before, 'the old file was saved before anything was tried');
    }
    // after a failed run the saved copy is there; the next good run uses it and does not write over it
    {
        const { root, save, rel, file, before } = setUp();
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool('reencode') }));
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'cleaned');
        assert.deepEqual(fs.readFileSync(path.join(save, rel)), before);
        assert.notDeepEqual(fs.readFileSync(file), before);
    }
    // bad path: a saved copy that is not the file as it is now (something else changed the file in between)
    {
        const { root, save, rel, file, before } = setUp();
        fs.mkdirSync(path.dirname(path.join(save, rel)), { recursive: true });
        fs.writeFileSync(path.join(save, rel), jpeg(FIELDS, 'another picture'));
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool() }), /saved copy from an earlier run differs/);
        assert.deepEqual(fs.readFileSync(file), before);
        assert.deepEqual(fs.readFileSync(path.join(save, rel)), jpeg(FIELDS, 'another picture'), 'and the older saved copy is not written over');
    }
    // bad path: the place of the saved copy is a link that points out of the save folder to a file that is not
    // there yet. "Is there a saved copy?" says no for such a link; the copy must then fail, not write through it
    {
        const { dir, root, save, rel, file, before } = setUp();
        fs.mkdirSync(path.dirname(path.join(save, rel)), { recursive: true });
        fs.symlinkSync(path.join(dir, 'elsewhere.jpg'), path.join(save, rel));
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool() }), /taken by something that is not a file/);
        assert.equal(fs.existsSync(path.join(dir, 'elsewhere.jpg')), false, 'nothing was written through the link');
        assert.deepEqual(fs.readFileSync(file), before);
        assert.deepEqual(leftovers(root), []);
    }
    // what a killed run leaves is removed, never trusted and never written through: a working folder with a half
    // file in it, and (planted) a link under the working prefix that points at a file outside the root
    {
        const { dir, root, save, rel, file } = setUp();
        const stale = path.join(path.dirname(file), WORK_PREFIX + 'AbCdEf');
        fs.mkdirSync(stale);
        fs.writeFileSync(path.join(stale, path.basename(file)), 'left over');
        const outside = path.join(dir, 'outside.txt');
        fs.writeFileSync(outside, 'not ours');
        fs.symlinkSync(outside, path.join(path.dirname(file), WORK_PREFIX + path.basename(file)));
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'cleaned');
        assert.deepEqual(leftovers(root), [path.join('album/sub', WORK_PREFIX + path.basename(file))], 'the folder a killed run left is gone; the link is not ours and stays');
        assert.equal(fs.readlinkSync(path.join(path.dirname(file), WORK_PREFIX + path.basename(file))), outside);
        assert.equal(fs.readFileSync(outside, 'utf8'), 'not ours', 'the file the link pointed at is untouched');
        assert.equal(fs.lstatSync(file).isFile(), true, 'and the original is still a file, not a link');
        assert.equal(readFields(file).some((l) => l.startsWith('GPS:')), false);
    }
    // rights, owner and file time are the original's, to the nanosecond, whatever the umask of the run is; the
    // saved copy has them too, so that `cp -p` from the save folder is the whole way back
    {
        const { root, save, rel, file } = setUp();
        fs.chmodSync(file, 0o664);
        spawnSync('touch', ['-d', '2010-06-24 18:03:25.123456789', file]);
        const was = fs.statSync(file, { bigint: true });
        const mask = process.umask(0o077);
        try {
            assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'cleaned');
        } finally {
            process.umask(mask);
        }
        for (const f of [file, path.join(save, rel)]) {
            const now = fs.statSync(f, { bigint: true });
            assert.equal(now.mode & 0o7777n, 0o664n, f);
            assert.equal(now.mtimeNs, was.mtimeNs, f);
            assert.equal(now.uid, was.uid, f);
        }
        assert.equal(was.mtimeNs % 1_000_000_000n, 123456789n, 'the test file really has a time finer than a millisecond');
    }
    // bad path: a file with a second name. The rename would leave the old content, GPS and all, under the other name
    {
        const { dir, root, save, rel, file, before } = setUp();
        fs.linkSync(file, path.join(dir, 'second-name.jpg'));
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool() }), /second name/);
        assert.deepEqual(fs.readFileSync(file), before);
        assert.equal(fs.existsSync(save), false);
    }
    // bad path: a position outside the EXIF GPS block, which the command does not remove. The file is not called
    // clean and not changed; a person decides
    {
        const { root, save, rel, file, before } = setUp(['IFD0:Make=X', 'XMP-exif:GPSLatitude=0', 'GPS:GPSLatitude=0']);
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool() }), /^Error: 1 GPS field\(s\) are still there \(XMP-exif\)$/);
        assert.deepEqual(fs.readFileSync(file), before);
        assert.deepEqual(leftovers(root), []);
    }
    // a half-written saved copy from a killed run (it has the .part name) does not count as a saved copy and does not block
    {
        const { root, save, rel, file, before } = setUp();
        fs.mkdirSync(path.dirname(path.join(save, rel)), { recursive: true });
        fs.writeFileSync(path.join(save, rel) + '.part', before.subarray(0, 10));
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'cleaned');
        assert.deepEqual(fs.readFileSync(path.join(save, rel)), before);
        assert.equal(fs.existsSync(path.join(save, rel) + '.part'), false);
        assert.notDeepEqual(fs.readFileSync(file), before);
    }
    // a real file whose name only begins like a working folder is never removed, and can be cleaned like any other
    {
        const { root, save, file } = setUp();
        const odd = path.join(path.dirname(file), WORK_PREFIX + 'x.jpg');
        const oddToo = path.join(path.dirname(file), WORK_PREFIX + 'abcdef'); // the exact shape of a working folder's name, but a file
        fs.writeFileSync(odd, jpeg(FIELDS, 'odd'));
        fs.writeFileSync(oddToo, 'a file');
        assert.equal(await cleanFile(root, 'album/sub/' + WORK_PREFIX + 'x.jpg', save, { exiftool: fakeExiftool() }), 'cleaned');
        assert.equal(fs.existsSync(odd), true);
        assert.equal(fs.readFileSync(oddToo, 'utf8'), 'a file');
    }
    // a working folder left by a run killed after its rename is removed also when the file is clean already; --check removes nothing
    {
        const { root, save, rel, file } = setUp(null);
        const stale = path.join(path.dirname(file), WORK_PREFIX + 'Zz09aB');
        fs.mkdirSync(stale);
        const notOurs = path.join(path.dirname(file), WORK_PREFIX + 'keep-this'); // a folder, but not named as mkdtemp names one
        fs.mkdirSync(notOurs);
        assert.equal(await cleanFile(root, rel, save, { check: true, exiftool: fakeExiftool() }), 'clean already');
        assert.equal(fs.existsSync(stale), true);
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'clean already');
        assert.equal(fs.existsSync(stale), false);
        assert.equal(fs.existsSync(notOurs), true);
    }
    // bad path: a link inside the save folder that leads back to the album. The original would count as its own
    // saved copy, be cleaned, and no old file would exist anywhere
    {
        const { root, save, rel, file, before } = setUp();
        fs.mkdirSync(path.join(save, 'album'), { recursive: true });
        fs.symlinkSync(path.dirname(file), path.join(save, 'album', 'sub'));
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool() }), /a link stands in the save folder/);
        assert.deepEqual(fs.readFileSync(file), before);
        // and the whole run refuses such a save folder before it asks exiftool anything
        const list = path.join(path.dirname(root), 'l.txt');
        fs.writeFileSync(list, rel + '\n');
        const calls: string[][] = [];
        const r = await run([root, list, save], fakeExiftool(undefined, calls));
        assert.equal(r.code, EXIT.usage);
        assert.match(r.lines[0]!, /^the save folder holds a link; usage/);
        assert.equal(calls.length, 0);
        fs.symlinkSync(save, save + '-link');
        assert.match((await run([root, list, save + '-link'], fakeExiftool())).lines[0]!, /^the save folder is a link; usage/);
        assert.match((await run([root, list, save + '-link/'], fakeExiftool())).lines[0]!, /^the save folder is a link; usage/, 'a slash at the end does not hide the link');
    }
    // A saved copy from an earlier run keeps its own rights and time. The case: the file was cleaned, then put
    // back by hand with a plain `cp` (new time, other rights) and cleaned again. The saved copy still holds the
    // true old time, and must not be given the time of the file as it is now.
    {
        const { root, save, rel, file, before } = setUp();
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'cleaned');
        const trueTime = fs.statSync(path.join(save, rel), { bigint: true }).mtimeNs;
        fs.writeFileSync(file, before); // the plain copy back: content right, time now
        fs.chmodSync(file, 0o600); // and other rights
        assert.equal(await cleanFile(root, rel, save, { exiftool: fakeExiftool() }), 'cleaned');
        const kept = fs.statSync(path.join(save, rel), { bigint: true });
        assert.equal(kept.mtimeNs, trueTime);
        assert.equal(kept.mode & 0o7777n, 0o644n);
    }
    // bad path: a hard link is a reason not to clean, and --check says so before the real run would
    {
        const { dir, root, save, rel, file } = setUp();
        fs.linkSync(file, path.join(dir, 'other-name.jpg'));
        await assert.rejects(cleanFile(root, rel, save, { check: true, exiftool: fakeExiftool() }), /second name/);
    }
    // bad path: a position field whose name does not begin with GPS is a position all the same
    {
        const only = setUp(['IFD0:Make=X', 'XMP-iptcExt:LocationCreatedGPSLatitude=0']);
        assert.deepEqual(await gpsFields(only.file, fakeExiftool()), ['XMP-iptcExt:LocationCreatedGPSLatitude']);
        await assert.rejects(cleanFile(only.root, only.rel, only.save, { exiftool: fakeExiftool() }), /1 GPS field\(s\) are still there \(XMP-iptcExt\)/);
        assert.deepEqual(fs.readFileSync(only.file), only.before);
    }
    // bad path: a folder stands where the saved copy should go
    {
        const { root, save, rel, file, before } = setUp();
        fs.mkdirSync(path.join(save, rel), { recursive: true });
        await assert.rejects(cleanFile(root, rel, save, { exiftool: fakeExiftool() }), /taken by something that is not a file/);
        assert.deepEqual(fs.readFileSync(file), before);
    }
    // bad path: a path that is not an original under the root is refused before exiftool is asked anything
    {
        const { root, save } = setUp();
        const calls: string[][] = [];
        await assert.rejects(cleanFile(root, '../x.jpg', save, { exiftool: fakeExiftool(undefined, calls) }), /not a path below the originals root/);
        assert.equal(calls.length, 0);
    }
}

async function testRun(): Promise<void> {
    const { dir, root, save, rel, file, before } = setUp();
    const second = 'album/b.jpg';
    const third = 'album/c.jpg';
    fs.writeFileSync(path.join(root, second), jpeg(FIELDS, 'b'));
    fs.writeFileSync(path.join(root, third), jpeg(null, 'c'));
    const list = path.join(dir, 'list.txt');
    fs.writeFileSync(list, `${rel}\r\n${second}\n\n${third}\n`);

    const check = await run([root, list, save, '--check'], fakeExiftool());
    assert.equal(check.code, EXIT.ok);
    assert.equal(check.lines.at(-1), 'CHECK: 2 would be cleaned, 1 clean already, of 3; nothing was changed');
    assert.deepEqual(fs.readFileSync(file), before);

    const said: string[] = [];
    const done = await run([root, list, save], fakeExiftool(), (line) => said.push(line));
    assert.equal(done.code, EXIT.ok);
    assert.deepEqual(said, done.lines, 'every line is handed over as it comes, so a killed run has shown how far it came');
    assert.deepEqual(done.lines, [`cleaned: "${rel}"`, `cleaned: "${second}"`, `clean already: "${third}"`, `DONE: 2 cleaned, 1 clean already, of 3; old files in ${save}`]);
    const again = await run([root, list, save], fakeExiftool());
    assert.equal(again.lines.at(-1), `DONE: 0 cleaned, 3 clean already, of 3; old files in ${save}`);

    // bad path: the run stops at the first file that fails; the files after it are not touched
    {
        const s = setUp();
        fs.writeFileSync(path.join(s.root, 'album/b.jpg'), jpeg(FIELDS, 'b'));
        fs.writeFileSync(path.join(s.root, 'album/c.jpg'), jpeg(FIELDS, 'c'));
        const l = path.join(s.dir, 'list.txt');
        fs.writeFileSync(l, `album/b.jpg\nalbum/none.jpg\nalbum/c.jpg\n`);
        const r = await run([s.root, l, s.save], fakeExiftool());
        assert.equal(r.code, EXIT.failed);
        assert.deepEqual(r.lines, ['cleaned: "album/b.jpg"', 'FAILED: "album/none.jpg": no such file', 'STOPPED after 1 cleaned, 0 clean already; the failed file and the 1 after it are as they were']);
        assert.deepEqual(fs.readFileSync(path.join(s.root, 'album/c.jpg')), jpeg(FIELDS, 'c'));
        // an error text of several lines stays on one line
        const t = await run([s.root, l, s.save], fakeExiftool('throwOnStrip'));
        assert.equal(t.code, EXIT.failed);
        assert.ok(t.lines.every((line) => !line.includes('\n')));
    }
    // bad path: no exiftool. Nothing is changed, and above all nothing is encoded again
    {
        const s = setUp();
        const l = path.join(s.dir, 'list.txt');
        fs.writeFileSync(l, s.rel + '\n');
        const none: Exiftool = async () => { throw Object.assign(new Error('spawn exiftool ENOENT'), { code: 'ENOENT' }); };
        const r = await run([s.root, l, s.save], none);
        assert.deepEqual(r, { code: EXIT.failed, lines: ['FAILED: exiftool cannot be run; nothing was changed'] });
        assert.deepEqual(fs.readFileSync(s.file), s.before);
        assert.equal(fs.existsSync(s.save), false);
    }
    // wrong arguments: all exit 64, and exiftool is never asked
    const empty = path.join(dir, 'empty.txt');
    fs.writeFileSync(empty, '\n\n');
    const twice = path.join(dir, 'twice.txt');
    fs.writeFileSync(twice, `${rel}\n${rel}\n`);
    fs.symlinkSync(path.join(root, 'album'), path.join(dir, 'link-into-root'));
    fs.symlinkSync(root, path.join(dir, 'root-link'));
    const cases: string[][] = [
        [root, list, ''], ['', list, save], [root, '', save], // an unset variable must not mean "here"
        [root, list, dir], [root, list, path.dirname(dir)], // a save folder around the originals: an old file could land on an original
        [], [root, list], [root, list, save, 'extra'], [root, list, save, '--force'], ['-h'],
        [path.join(dir, 'missing'), list, save], [list, list, save], [root, path.join(dir, 'missing.txt'), save],
        [root, empty, save], [root, twice, save],
        [root, list, root], [root, list, path.join(root, 'saved')], [root, list, path.join(root, 'new', 'deeper')], // old files must not land among the originals
        [root, list, path.join(dir, 'link-into-root', 'saved')], [path.join(dir, 'root-link'), list, path.join(root, 'saved')], // also not through a link
    ];
    // a save folder whose name only begins like "..", beside... inside the root, is inside; one beside the root is fine
    assert.equal((await run([root, list, path.join(root, '..saved')], fakeExiftool())).code, EXIT.usage);
    assert.equal((await run([root, list, path.join(dir, 'originals-saved'), '--check'], fakeExiftool())).code, EXIT.ok);
    for (const argv of cases) {
        const calls: string[][] = [];
        const r = await run(argv, fakeExiftool(undefined, calls));
        assert.equal(r.code, EXIT.usage, JSON.stringify(argv));
        assert.match(r.lines[0]!, /; usage: cleanGps\.ts /);
        assert.equal(calls.length, 0);
    }
}

function testCommandLine(): void {
    // the real program is not installed here (and if it is, the made-up files are not real EXIF): either way the
    // command line must end with a code and a message, never a stack trace
    const s = setUp();
    const l = path.join(s.dir, 'list.txt');
    fs.writeFileSync(l, s.rel + '\n');
    const script = path.join(import.meta.dirname, 'cleanGps.ts');
    const none = spawnSync(process.execPath, ['--no-warnings=ExperimentalWarning', script], { encoding: 'utf8' });
    assert.equal(none.status, EXIT.usage);
    assert.match(none.stderr, /^three paths are needed; usage: /);
    assert.equal(none.stdout, '');
    const r = spawnSync(process.execPath, ['--no-warnings=ExperimentalWarning', script, s.root, l, s.save], { encoding: 'utf8', env: { ...process.env, PATH: s.dir } });
    assert.equal(r.status, EXIT.failed);
    assert.equal(r.stderr, 'FAILED: exiftool cannot be run; nothing was changed\n');
    assert.equal(r.stdout, '');
    assert.deepEqual(fs.readFileSync(s.file), s.before);
}

/** The part that runs the real program, tried with small programs of our own that fail the ways exiftool can. */
async function testExiftoolProgram(): Promise<void> {
    const dir = tmpDir();
    const script = (name: string, body: string): string => {
        const file = path.join(dir, name);
        fs.writeFileSync(file, `#!/bin/sh\n${body}\n`, { mode: 0o755 });
        return file;
    };
    // good path: what the program writes is what comes back, bytes and all
    assert.deepEqual(await exiftoolProgram(script('ok', 'printf "13.25\\n"'))(['-ver']), Buffer.from('13.25\n'));
    // bad path: it fails and says why. The last line it said is the reason; what it put in quotes (it could be a
    // serial number or a name) is left out, and Node's own text with the whole command line is not used
    const failing = exiftoolProgram(script('fails', `echo "Warning: first line" >&2; echo "Error: bad value 'SERIAL-12345' for \\"Nomen Nescio\\" in SerialNumber" >&2; exit 1`));
    await assert.rejects(failing(['x.jpg']), (e: Error) => {
        assert.equal(e.message, 'exiftool: Error: bad value (…) for (…) in SerialNumber');
        return true;
    });
    // bad path: it fails without a word, and it is not there at all
    await assert.rejects(exiftoolProgram(script('silent', 'exit 3'))([]), /^Error: exiftool could not be run \(3\)$/);
    await assert.rejects(exiftoolProgram(path.join(dir, 'none'))([]), /^Error: exiftool could not be run \(ENOENT\)$/);
}

async function runAll(): Promise<void> {
    await testExiftoolProgram();
    testSplitJpeg();
    await testFieldLists();
    await testDifference();
    testListedFile();
    await testCleanFile();
    await testRun();
    testCommandLine();
    console.log('cleanGps tests passed');
}

await runAll();
