/**
 * FEATURED-01 (2026-11-27): an album flagged `featured` is emitted with `featured: true` on its root
 * Child and ordered FIRST in the root album's children — above the pinned Internationella/Demoparties —
 * so the frontend renders it in the top "Featured" section. Non-featured order is unchanged.
 */
import assert from 'assert';
import { openDb } from './db/db.ts';
import { Tree } from './tree.ts';
import { buildAlbumFile } from './generate.ts';

function run(): void {
  const db = openDb(); // in-memory, migrations applied (008 adds items.featured)
  db.setSetting('root_id', '1');
  db.setSetting('album_sort', 'title');
  const ins = (id: number, parent: number | null, type: 'album' | 'photo', title: string, pc: string): void =>
    void db.run(
      'INSERT INTO items (id, type, parent_id, position, title, path_component, url_segment) VALUES (?,?,?,?,?,?,?)',
      id, type, parent, id, title, pc, pc,
    );

  ins(1, null, 'album', 'Root', '');
  ins(10, 1, 'album', 'Internationella', 'internationella');
  ins(20, 1, 'album', 'Demoparties', 'demoparties');
  ins(30, 1, 'album', 'Alpha', 'alpha');
  ins(40, 1, 'album', 'Glitched', 'glitched');
  for (const [p, pc] of [[10, 'a.jpg'], [20, 'b.jpg'], [30, 'c.jpg'], [40, 'd.jpg']] as const) ins(1000 + p, p, 'photo', pc, pc);
  db.run('UPDATE items SET featured = 1 WHERE id = 40');

  db.run("UPDATE items SET website = 'https://example.org/' WHERE id = 40");

  const children = buildAlbumFile(new Tree(db), 1).file.children;
  // Featured albums keep their normal position (pins first, then alpha); the flag marks them for the
  // frontend's top section, but they also stay in the main list.
  assert.deepStrictEqual(
    children.map((c) => c.title),
    ['Internationella', 'Demoparties', 'Alpha', 'Glitched'],
    'normal order (pins, then alpha) — featured not reordered',
  );
  assert.strictEqual(children.find((c) => c.id === 40)!.featured, true, 'featured flag emitted');
  assert.strictEqual(children.find((c) => c.id === 30)!.featured, undefined, 'non-featured omits the flag');
  assert.strictEqual(children.find((c) => c.id === 40)!.website, 'https://example.org/', 'web page on the list entry (WEB-01)');
  assert.ok(!('website' in children.find((c) => c.id === 30)!), 'omitted when unset');
  // link previews (SEO-04): the root shows the first featured album's picture, the 1024px copy when there is one
  assert.strictEqual(buildAlbumFile(new Tree(db), 1).file.metadata.previewImage, '/g2data/albums/glitched/d.jpg');
  db.run("INSERT INTO media (item_id, resize_at) VALUES (1040, '2026-01-01')");
  assert.strictEqual(buildAlbumFile(new Tree(db), 1).file.metadata.previewImage, '/g2data/resized/glitched/d.jpg');
  assert.strictEqual(buildAlbumFile(new Tree(db), 30).file.metadata.previewImage, '/g2data/albums/alpha/c.jpg');
  // order field matches the array index so the modern list agrees
  assert.deepStrictEqual(children.map((c) => c.order), [0, 1, 2, 3], 'order reflects the array index');

  console.log('featured tests passed');
}

run();
