-- Per-album "skin" (THEME-ALBUM-01, operator 2026-11-27). A nullable skin name on an album selects a
-- customer-specific look from the data-driven skins registry (skins.json on prod). Like owner_override,
-- it cascades to the album's subtree (resolved at generation: an item's effective skin is the nearest
-- ancestor-or-self album's skin). The admin handler marks the whole subtree dirty when it changes, so
-- descendants regenerate.
--
-- Added to items_dirty_update (editing only this must still mark the album dirty). SQLite can't ALTER a
-- trigger, so it is dropped and recreated with the column.
ALTER TABLE items ADD COLUMN skin TEXT;

DROP TRIGGER items_dirty_update;

CREATE TRIGGER items_dirty_update AFTER UPDATE OF parent_id, position, order_weight, title, description, summary, path_component,
    url_segment, event_at, width, height, thumb_width, thumb_height, owner_id, view_count, hidden, deleted_at, photographer, owner_override, skin ON items
    WHEN OLD.parent_id IS NOT NEW.parent_id OR OLD.position IS NOT NEW.position OR OLD.order_weight IS NOT NEW.order_weight
        OR OLD.title IS NOT NEW.title OR OLD.description IS NOT NEW.description OR OLD.summary IS NOT NEW.summary
        OR OLD.path_component IS NOT NEW.path_component OR OLD.url_segment IS NOT NEW.url_segment OR OLD.event_at IS NOT NEW.event_at
        OR OLD.width IS NOT NEW.width OR OLD.height IS NOT NEW.height OR OLD.thumb_width IS NOT NEW.thumb_width
        OR OLD.thumb_height IS NOT NEW.thumb_height OR OLD.owner_id IS NOT NEW.owner_id OR OLD.view_count IS NOT NEW.view_count
        OR OLD.hidden IS NOT NEW.hidden OR OLD.deleted_at IS NOT NEW.deleted_at OR OLD.photographer IS NOT NEW.photographer
        OR OLD.owner_override IS NOT NEW.owner_override OR OLD.skin IS NOT NEW.skin
    BEGIN
    INSERT INTO dirty_albums (album_id) SELECT OLD.parent_id WHERE OLD.parent_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM dirty_albums WHERE album_id = OLD.parent_id);
    INSERT INTO dirty_albums (album_id) SELECT NEW.parent_id WHERE NEW.parent_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM dirty_albums WHERE album_id = NEW.parent_id);
    INSERT INTO dirty_albums (album_id) SELECT NEW.id WHERE NEW.type = 'album'
        AND NOT EXISTS (SELECT 1 FROM dirty_albums WHERE album_id = NEW.id);
    UPDATE items SET changed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = NEW.id AND changed_at = OLD.changed_at;
END;
