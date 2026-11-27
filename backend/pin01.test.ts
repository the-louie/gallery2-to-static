/**
 * PIN-01 (Sprint 21 T-02): the root album's children are ordered so newly-updated albums rise to the
 * top — pinned titles first, then by the newest day a photo was added below them (max descendant
 * `created_at`, day-truncated), same-day albums keeping their existing (alphabetical) order. The
 * emitted `order` field matches the array order so the modern list's default 'order-asc' agrees with
 * the classic list's array order. Root only.
 */
import assert from 'assert';
import { openDb } from './db/db.ts';
import { Tree } from './tree.ts';
import { buildAlbumFile } from './generate.ts';

let idSeq = 1000;
function addAlbum(db: ReturnType<typeof openDb>, id: number, parent: number | null, title: string, pc: string): void {
    db.run(
        'INSERT INTO items (id, type, parent_id, position, title, path_component, url_segment) VALUES (?, ?, ?, ?, ?, ?, ?)',
        id, 'album', parent, id, title, pc, pc,
    );
}
function addPhoto(db: ReturnType<typeof openDb>, parent: number, pc: string, createdAt: string): void {
    const id = idSeq++;
    db.run(
        'INSERT INTO items (id, type, parent_id, position, title, path_component, url_segment, created_at, width, height) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
        id, 'photo', parent, id, pc, pc, pc, createdAt, 64, 48,
    );
}

function run(): void {
    const db = openDb(); // in-memory, migrations applied
    db.setSetting('root_id', '1');
    db.setSetting('album_sort', 'title');

    // Root (1) with four top-level albums, each with one photo of a known upload day:
    addAlbum(db, 1, null, 'Root', '');
    addAlbum(db, 10, 1, 'Alpha', 'alpha');       // import day
    addAlbum(db, 20, 1, 'Beta', 'beta');         // newer upload
    addAlbum(db, 30, 1, 'Gamma', 'gamma');       // import day (ties with Alpha)
    addAlbum(db, 40, 1, 'Internationella', 'internationella'); // pinned title, import day
    addPhoto(db, 10, 'a.jpg', '2026-10-26T08:32:11.100Z');
    addPhoto(db, 20, 'b.jpg', '2026-11-20T09:00:00.000Z'); // the only genuinely newer album
    addPhoto(db, 30, 'g.jpg', '2026-10-26T08:32:12.900Z'); // same day as Alpha, later second — must NOT reorder
    addPhoto(db, 40, 'i.jpg', '2026-10-26T08:00:00.000Z');

    const t = new Tree(db);
    const { file } = buildAlbumFile(t, 1);
    const titles = file.children.map((c) => c.title);
    const orders = file.children.map((c) => c.order);

    // Pinned first; then newest-day first (Beta); then the two import-day albums in alphabetical order
    // (Alpha before Gamma) — day-truncation ignores the sub-second import difference.
    assert.deepStrictEqual(titles, ['Internationella', 'Beta', 'Alpha', 'Gamma'], 'root order: pins, then recency, then stable alpha');
    // `order` matches the array position so the modern list's 'order-asc' agrees with the classic list.
    assert.deepStrictEqual(orders, [0, 1, 2, 3], 'order field reflects the final array index');

    // latestUploadDay is the day-truncated max descendant upload, null only without photos.
    assert.strictEqual(t.latestUploadDay(20), '2026-11-20', 'Beta newest upload day');
    assert.strictEqual(t.latestUploadDay(10), '2026-10-26', 'Alpha import day');

    console.log('pin01 tests passed');
}

run();
