import { Link } from 'react-router-dom';
import type { Album, Child, Image } from '@/types';
import { AlbumWebsiteLink } from '@/components/AlbumWebsite';
import { getItemPath } from '@/utils/albumPath';
import { getAlbumThumbnailUrl, getImageUrl } from '@/utils/imageUrl';
import { parseBBCodeDecoded } from '@/utils/bbcode';
import { formatG2Date } from '@/utils/matrixPaging';
import { truncateTitle } from '@/utils/matrixPeers';
import { displayTitle } from '@/utils/displayTitle';
import { photoAltText, type TitleAlbum } from '../../../../shared/pageTitle';

/**
 * Props for the MatrixThumbMatrix component
 */
export interface MatrixThumbMatrixProps {
  /** Path of the album the items are in (ends with /) */
  albumPath: string;
  /** The items of this page */
  items: Child[];
  /**
   * The album the items are in, whole (every photo, in the album's own order). With it a photo's
   * thumbnail gets the describing text of the static page ("Fredag, DreamHack Summer 2008, bild 3 av 39").
   */
  album?: TitleAlbum;
}

function thumbnailUrl(item: Child): string | null {
  if (item.type === 'GalleryAlbumItem') return getAlbumThumbnailUrl(item as Album);
  return item.thumbnailMissing ? null : getImageUrl(item as Image, true);
}

/** One cell: thumbnail, title, album summary, Date / Size / Views (Gallery 2.0 ItemInfo). */
function ItemCell({ item, albumPath, album }: { item: Child; albumPath: string; album?: TitleAlbum }) {
  const isAlbum = item.type === 'GalleryAlbumItem';
  const href = getItemPath(item, albumPath);
  const src = thumbnailUrl(item);
  // Gallery 2 counted every item below (photos and albums); older data has only the photo count
  const total = item.totalDescendantCount ?? item.totalDescendantImageCount ?? 0;
  const count = item.childCount ?? 0;
  const summary = item.summary?.trim();
  // a photo is described by where it was taken; an album, or a photo without its album, by its title
  const alt = (!isAlbum && album ? photoAltText(album, item) : '') || (item.title ?? '');
  return (
    <div className={isAlbum ? 'giAlbumCell gcBackground1' : 'giItemCell'}>
      <div>
        {src ? (
          <Link to={href}>
            <img src={src} width={150} height={150} className="giThumbnail" alt={alt} loading="lazy" decoding="async" />
          </Link>
        ) : (
          <Link to={href} className="giMissingThumbnail">
            no thumbnail
          </Link>
        )}
      </div>
      {item.title && <p className="giTitle">{isAlbum ? item.title : displayTitle(item.title)}</p>}
      {isAlbum && summary && <p className="giDescription">{parseBBCodeDecoded(truncateTitle(summary, 256))}</p>}
      {item.website && (
        <p className="giDescription">
          <AlbumWebsiteLink url={item.website} />
        </p>
      )}
      <div className="block-core-ItemInfo giInfo">
        {item.timestamp != null && <span className="date summary">Date: {formatG2Date(item.timestamp)}</span>}
        {!isAlbum && item.photographer?.trim() && (
          <span className="photographer summary">Fotograf: {item.photographer.trim()}</span>
        )}
        {isAlbum && count > 0 && (
          // "(N items total)": Gallery 2 counted all items below; the export counts the photos
          <span className="size summary">
            Size: {count} {count === 1 ? 'item' : 'items'}
            {total > count && ` (${total} items total)`}
          </span>
        )}
        {(item.viewCount ?? 0) > 0 && <span className="viewCount summary">Views: {item.viewCount}</span>}
      </div>
    </div>
  );
}

/**
 * The album's thumbnails (classic theme). Originally Gallery 2's fixed 3-column `gsThumbMatrix` table;
 * since GRID-01 (operator 2026-11-26) a width-driven grid that flows as many columns as the viewport
 * fits (modern screens are far wider than 2006's), albums on the grey `giAlbumCell` background, photos
 * in `giItemCell`. All items on one page, thumbnails lazy-loaded (no pager).
 *
 * @example
 * ```tsx
 * <MatrixThumbMatrix albumPath="/dreamhack/" items={children} />
 * ```
 */
export function MatrixThumbMatrix({ albumPath, items, album }: MatrixThumbMatrixProps) {
  return (
    <div className="gbBlock">
      <div className="gsThumbMatrix">
        {items.map((item) => (
          <ItemCell key={item.id} item={item} albumPath={albumPath} album={album} />
        ))}
      </div>
    </div>
  );
}
