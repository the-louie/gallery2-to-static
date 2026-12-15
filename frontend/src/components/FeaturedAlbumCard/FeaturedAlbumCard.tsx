/**
 * A featured album on the root page in the modern themes (VIEW-06): the album's picture on the left,
 * its text on the right. `wide` takes the whole row, the other size half of it; on phones both
 * stack the picture over the text.
 *
 * The title is the card's link and covers the whole card; sub-album and website links lie above it.
 *
 * @module frontend/src/components/FeaturedAlbumCard
 */
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useAlbumData } from "@/hooks/useAlbumData";
import { parseBBCodeDecoded, extractUrlFromBBCode } from "@/utils/bbcode";
import { decodeHtmlEntities } from "@/utils/decodeHtmlEntities";
import { formatAlbumDate } from "@/utils/dateUtils";
import { getAlbumHighlightImageUrl, RESIZED_BASE_URL } from "@/utils/imageUrl";
import { titleToSegment, withTrailingSlash } from "@/utils/albumPath";
import { sortItems } from "@/utils/sorting";
import type { Album } from "@/types";
import "./FeaturedAlbumCard.css";

/** How many sub-albums are linked: more would make the half card taller than its picture can fill */
const SUBALBUMS_WIDE = 8;
const SUBALBUMS_HALF = 4;

export interface FeaturedAlbumCardProps {
  album: Album;
  /** The album's sub-albums; the newest are linked (8 on the wide card, 4 on the half one). */
  subalbums: Album[];
  /** The whole row instead of half of it. */
  wide?: boolean;
}

/**
 * @example
 * ```tsx
 * <FeaturedAlbumCard album={album} subalbums={subalbums} wide />
 * ```
 */
export function FeaturedAlbumCard({
  album,
  subalbums,
  wide = false,
}: FeaturedAlbumCardProps) {
  const titleId = `featured-album-title-${album.id}`;
  const href = withTrailingSlash(
    album.path ?? `/${titleToSegment(album.title)}`
  );

  // The root list carries a shortened description; the album's own file has all of it (cached:
  // the root page loads it for the sub-albums anyway)
  const { metadata } = useAlbumData(album.id);
  const description = (
    metadata?.albumDescription ||
    album.description ||
    album.summary ||
    ""
  ).trim();

  // The export's 1024px copy has the original's path; a photo without one falls back to the original
  const [useOriginal, setUseOriginal] = useState(false);
  const [imageFailed, setImageFailed] = useState(false);
  const resizedUrl = getAlbumHighlightImageUrl(album, RESIZED_BASE_URL);
  const imageUrl = useOriginal ? getAlbumHighlightImageUrl(album) : resizedUrl;

  const website =
    (metadata?.website ? { url: metadata.website, label: undefined } : null) ??
    extractUrlFromBBCode(album.summary ?? "") ??
    extractUrlFromBBCode(description);
  const date = formatAlbumDate(album.timestamp ?? null);
  const owner = decodeHtmlEntities(album.ownerName?.trim() ?? "");
  const title = album.title?.trim();
  const images = album.totalDescendantImageCount;

  const newest = useMemo(
    () =>
      sortItems([...subalbums], "date-desc").slice(
        0,
        wide ? SUBALBUMS_WIDE : SUBALBUMS_HALF
      ),
    [subalbums, wide]
  );
  const more = subalbums.length - newest.length;

  return (
    <article
      className={`featured-album ${wide ? "featured-album-wide" : "featured-album-half"}`}
      aria-labelledby={titleId}
    >
      {imageUrl && !imageFailed && (
        <div className="featured-album-picture">
          <img
            src={imageUrl}
            alt=""
            fetchPriority="high"
            onError={() =>
              useOriginal ? setImageFailed(true) : setUseOriginal(true)
            }
          />
        </div>
      )}
      <div className="featured-album-text">
        <h3 id={titleId} className="featured-album-title">
          <Link to={href} className="featured-album-link">
            {title ? parseBBCodeDecoded(title, { links: false }) : "Untitled Album"}
          </Link>
        </h3>
        {description && (
          <p className="featured-album-description">
            {parseBBCodeDecoded(description, { links: false })}
          </p>
        )}
        <ul className="featured-album-facts">
          {images != null && (
            <li>
              {images} {images === 1 ? "image" : "images"}
            </li>
          )}
          {date && <li>{date}</li>}
          {owner && owner.toLowerCase() !== title?.toLowerCase() && (
            <li>{owner}</li>
          )}
          {website && (
            <li>
              <a href={website.url} target="_blank" rel="noopener noreferrer">
                {decodeHtmlEntities(website.label ?? website.url)}
              </a>
            </li>
          )}
        </ul>
        {newest.length > 0 && (
          <ul className="featured-album-subalbums" aria-label="Subalbums">
            {newest.map((sub) => (
              <li key={sub.id}>
                <Link to={sub.path ? withTrailingSlash(sub.path) : `/album/${sub.id}`}>
                  {sub.title?.trim()
                    ? parseBBCodeDecoded(sub.title.trim(), { links: false })
                    : "Untitled"}
                </Link>
              </li>
            ))}
            {more > 0 && (
              <li>
                <Link to={href} className="featured-album-more">
                  {more} more
                </Link>
              </li>
            )}
          </ul>
        )}
      </div>
    </article>
  );
}
