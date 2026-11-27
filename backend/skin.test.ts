/**
 * THEME-ALBUM-01 (Sprint 22 T-02): a nullable `items.skin` on an album cascades to its subtree
 * (effectiveSkin, nearest ancestor-or-self), is emitted into the album metadata, and onto the album's
 * Child in the parent list (so the root list can render the skin background). Emitted only when set.
 */
import assert from 'assert';
import { openDb } from './db/db.ts';
import { Tree } from './tree.ts';
import { buildAlbumFile } from './generate.ts';

function run(): void {
  const db = openDb(); // in-memory, migrations applied (007 adds items.skin)
  db.setSetting('root_id', '1');
  db.setSetting('album_sort', 'title');
  const ins = (id: number, parent: number | null, type: 'album' | 'photo', title: string, pc: string): void =>
    void db.run(
      'INSERT INTO items (id, type, parent_id, position, title, path_component, url_segment) VALUES (?,?,?,?,?,?,?)',
      id, type, parent, id, title, pc, pc,
    );

  // root(1) > Customer(10, skin=glitched) > Sub(11) > photo(100); sibling Other(20) > photo(200), no skin
  ins(1, null, 'album', 'Root', '');
  ins(10, 1, 'album', 'Customer', 'customer');
  ins(11, 10, 'album', 'Sub', 'sub');
  ins(100, 11, 'photo', 'p', 'p.jpg');
  ins(20, 1, 'album', 'Other', 'other');
  ins(200, 20, 'photo', 'q', 'q.jpg');
  db.run("UPDATE items SET skin = 'glitched' WHERE id = 10");

  const t = new Tree(db);

  // cascade
  assert.strictEqual(t.effectiveSkin(t.byId.get(10)!), 'glitched', 'the album itself');
  assert.strictEqual(t.effectiveSkin(t.byId.get(11)!), 'glitched', 'cascades to sub-album');
  assert.strictEqual(t.effectiveSkin(t.byId.get(100)!), 'glitched', 'cascades to photo');
  assert.strictEqual(t.effectiveSkin(t.byId.get(20)!), null, 'sibling without a skin is null');

  // metadata.skin present on the skinned album + its sub-album, absent on the sibling
  assert.strictEqual(buildAlbumFile(t, 10).file.metadata.skin, 'glitched');
  assert.strictEqual(buildAlbumFile(t, 11).file.metadata.skin, 'glitched');
  assert.strictEqual(buildAlbumFile(t, 20).file.metadata.skin, undefined, 'no skin key when unset');

  // skinOwned marks only the album that directly sets the skin (so sub-albums keep their title)
  assert.strictEqual(buildAlbumFile(t, 10).file.metadata.skinOwned, true, 'owning album');
  assert.strictEqual(buildAlbumFile(t, 11).file.metadata.skinOwned, undefined, 'sub-album inherits, does not own');

  // root list: the skinned album's Child carries skin; the sibling's does not
  const rootChildren = buildAlbumFile(t, 1).file.children;
  assert.strictEqual(rootChildren.find((c) => c.id === 10)!.skin, 'glitched');
  assert.strictEqual(rootChildren.find((c) => c.id === 20)!.skin, undefined);

  console.log('skin tests passed');
}

run();
