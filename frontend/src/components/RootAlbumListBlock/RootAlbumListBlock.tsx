/**
 * RootAlbumListBlock Component
 *
 * Renders a single root-level album as a rich block. The block (title, description, metadata,
 * and in classic theme the thumb) is a single link to the album page; the optional event
 * website link and the subalbums section are excluded so they keep their own behavior.
 *
 * Contains: album title (bold), description, optional website link from summary/description,
 * metadata (Date, Owner), and subalbums list. Subalbums show at most the latest 10 (by
 * timestamp descending); when more exist, "...and more!" is shown. Original theme shows all
 * subalbums. Two-column layout (album left, subalbums right); stacks on narrow viewports.
 *
 * Block background uses the album highlight image when present (faded, blurred layer).
 *
 * @module frontend/src/components/RootAlbumListBlock
 */

import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { parseBBCodeDecoded, extractUrlFromBBCode } from '@/utils/bbcode';
import { cssUrl } from '@/utils/cssUrl';
import { decodeHtmlEntities } from '@/utils/decodeHtmlEntities';
import { formatAlbumDate } from '@/utils/dateUtils';
import { getAlbumHighlightImageUrl, getAlbumThumbnailUrl } from '@/utils/imageUrl';
import { titleToSegment, withTrailingSlash } from '@/utils/albumPath';
import { sortItems } from '@/utils/sorting';
import { useTheme } from '@/contexts/ThemeContext';
import { useSkin } from '@/contexts';
import type { Album } from '@/types';
import './RootAlbumListBlock.css';

const ROOT_ALBUM_SUBALBUMS_DISPLAY_LIMIT = 10;

export interface RootAlbumListBlockProps {
  /** The root-level album to display. */
  album: Album;
  /** Immediate child albums (from loadAlbum). */
  subalbums: Album[];
  /** Optional; reserved for future use. Navigation is via Link. */
  onAlbumClick?: (album: Album) => void;
  /** Optional CSS class name. */
  className?: string;
  /** Optional id prefix, so the same album rendered twice (e.g. in the Featured section) keeps unique ids. */
  idPrefix?: string;
}

/**
 * RootAlbumListBlock component
 *
 * @param props - Component props
 * @returns React component
 */
export function RootAlbumListBlock({
  album,
  subalbums,
  onAlbumClick: _onAlbumClick,
  className,
  idPrefix = '',
}: RootAlbumListBlockProps) {
  const titleId = `${idPrefix}root-album-title-${album.id}`;

  const parsedTitle = useMemo(() => {
    const t = album.title?.trim();
    return t ? parseBBCodeDecoded(t, { links: false }) : 'Untitled Album'; // rendered inside the block <Link>
  }, [album.title]);

  const extUrl = useMemo(
    // summary first, then description: description links are shown as text inside the block
    // link (LOGIC-27), so this is the only place a description URL stays clickable
    () => extractUrlFromBBCode(album.summary ?? '') ?? extractUrlFromBBCode(album.description ?? ''),
    [album.summary, album.description],
  );

  const dateStr = useMemo(() => formatAlbumDate(album.timestamp ?? null), [album.timestamp]);
  const showOwner = Boolean(album.ownerName?.trim());
  const showDescription = Boolean(album.description?.trim());
  const { isClassic } = useTheme();
  const showSubalbums = subalbums.length > 0;

  const displaySubalbums = useMemo(() => {
    const sorted = sortItems([...subalbums], 'date-desc');
    if (isClassic) {
      return sorted;
    }
    return sorted.slice(0, ROOT_ALBUM_SUBALBUMS_DISPLAY_LIMIT);
  }, [subalbums, isClassic]);
  const hasMoreSubalbums =
    !isClassic && subalbums.length > ROOT_ALBUM_SUBALBUMS_DISPLAY_LIMIT;

  const linkTo = withTrailingSlash(album.path ?? `/${titleToSegment(album.title)}`);
  const highlightImageUrl = getAlbumHighlightImageUrl(album);
  const thumbnailUrl = getAlbumThumbnailUrl(album);
  const safeBgUrl = highlightImageUrl != null ? cssUrl(highlightImageUrl) : undefined;

  // THEME-ALBUM-01: a skinned album's decorative/animated background replaces the highlight band.
  const { byName } = useSkin();
  const skinBg = byName(album.skin)?.background ?? null;
  const bgImage = (skinBg?.asset ? cssUrl(skinBg.asset) : undefined) ?? safeBgUrl;
  const showBg = !isClassic && (bgImage != null || skinBg?.catalogue != null);
  const bgClassName = [
    'root-album-list-block-bg',
    skinBg ? 'skin-bg' : '',
    skinBg?.animated ? 'skin-bg-animated' : '',
    skinBg?.catalogue ? `skin-bg-${skinBg.catalogue}` : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <article
      className={className ? `root-album-list-block ${className}` : 'root-album-list-block'}
      aria-labelledby={titleId}
    >
      {showBg && (
        // The highlight band opens the album like "...and more!" (operator, 2026-10-26, QA-02); the
        // block link below is the accessible one, so this one is hidden from assistive tech and tab order
        <Link
          to={linkTo}
          className={bgClassName}
          aria-hidden="true"
          tabIndex={-1}
          style={bgImage ? { backgroundImage: bgImage } : undefined}
          {...(skinBg ? { 'data-skin': album.skin ?? undefined } : {})}
        />
      )}
      <div className="root-album-list-block-inner">
        <div className="root-album-list-block-main">
          <Link
            to={linkTo}
            className="root-album-list-block-block-link"
            aria-label={`Open album: ${decodeHtmlEntities(album.title || 'Untitled')}`}
          >
            {isClassic && (
              <div className="root-album-list-block-thumb">
                {thumbnailUrl != null ? (
                  <img
                    src={thumbnailUrl}
                    alt=""
                    className="root-album-list-block-thumb-img"
                    width={160}
                    height={120}
                  />
                ) : (
                  <span className="root-album-list-block-thumb-placeholder">No image</span>
                )}
              </div>
            )}
            <div className="root-album-list-block-content">
              <h2 id={titleId} className="root-album-list-block-title">
                {isClassic && <span className="root-album-list-block-title-prefix">Album: </span>}
                <span className="root-album-list-block-title-text">{parsedTitle}</span>
              </h2>
              {showDescription && (
                <p className="root-album-list-block-description">
                  {/* inside the block <Link>: no nested anchors (LOGIC-27) */}
                  {parseBBCodeDecoded(album.description!.trim(), { links: false })}
                </p>
              )}
              <dl className="root-album-list-block-meta">
                {dateStr && (
                  <>
                    <dt className="root-album-list-block-meta-dt">Date</dt>
                    <dd className="root-album-list-block-meta-dd">{dateStr}</dd>
                  </>
                )}
                {showOwner && (
                  <>
                    <dt className="root-album-list-block-meta-dt">Owner</dt>
                    <dd className="root-album-list-block-meta-dd">
                      {decodeHtmlEntities(album.ownerName!)}
                    </dd>
                  </>
                )}
                {album.totalDescendantImageCount != null && (
                  <>
                    <dt className="root-album-list-block-meta-dt">Images</dt>
                    <dd className="root-album-list-block-meta-dd">
                      {album.totalDescendantImageCount}
                    </dd>
                  </>
                )}
              </dl>
            </div>
          </Link>
          {extUrl && (
            <p className="root-album-list-block-website">
              <a
                href={extUrl.url}
                target="_blank"
                rel="noopener noreferrer"
                className="root-album-list-block-website-link"
              >
                {decodeHtmlEntities(extUrl.label ?? extUrl.url)}
              </a>
            </p>
          )}
        </div>
        {showSubalbums && (
          <section
            className="root-album-list-block-subalbums"
            role="region"
            aria-label="Subalbums"
          >
            {isClassic && (
              <strong className="root-album-list-block-subalbums-heading">Subalbums:</strong>
            )}
            <ul className="root-album-list-block-subalbums-list">
              {displaySubalbums.map((sub) => (
                <li key={sub.id}>
                  <Link
                    to={`/album/${sub.id}`}
                    className="root-album-list-block-subalbum-link"
                  >
                    {sub.title?.trim() ? parseBBCodeDecoded(sub.title.trim(), { links: false }) : 'Untitled'}
                  </Link>
                </li>
              ))}
            </ul>
            {hasMoreSubalbums && (
              <Link
                to={linkTo}
                className="root-album-list-block-subalbums-more"
              >
                ...and more!
              </Link>
            )}
          </section>
        )}
      </div>
    </article>
  );
}
