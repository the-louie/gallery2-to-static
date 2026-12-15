import { decodeHtmlEntities } from "@/utils/decodeHtmlEntities";
import { websiteLead } from "../../../../shared/websiteLead";
import "./AlbumWebsite.css";

/** The site's name as album lists show it: `https://www.birdie.org/x` → `www.birdie.org`; null unless http(s). */
function siteName(url: string | null | undefined): string | null {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

export interface AlbumWebsiteLinkProps {
  /** The album's web page (`album.website`); nothing is shown without one */
  url: string | null | undefined;
  className?: string;
}

/**
 * The short link to an album's web page in album lists (WEB-01): only the site's name.
 *
 * @example
 * ```tsx
 * <AlbumWebsiteLink url={album.website} />
 * ```
 */
export function AlbumWebsiteLink({ url, className }: AlbumWebsiteLinkProps) {
  const name = siteName(url);
  if (!url || !name) return null;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
    >
      {name}
    </a>
  );
}

export interface AlbumWebsiteProps {
  /** The album's title */
  title: string | null;
  /** The event's web page (`metadata.website`); nothing is shown without one */
  url: string | null | undefined;
  /** The theme's class for description text, so the line looks like the description above it */
  className: string;
}

/**
 * "Läs mer om <album> här: <url>" under an album's description (WEB-01). The whole line is the link;
 * only the address looks like one.
 *
 * @example
 * ```tsx
 * <AlbumWebsite title={metadata.albumTitle} url={metadata.website} className="giDescription" />
 * ```
 */
export function AlbumWebsite({ title, url, className }: AlbumWebsiteProps) {
  if (!url || !title?.trim() || !/^https?:\/\//i.test(url)) return null;
  return (
    <p className={`album-website ${className}`}>
      <a href={url} target="_blank" rel="noopener noreferrer">
        {websiteLead(decodeHtmlEntities(title))}{" "}
        <span className="album-website-url">{url}</span>
      </a>
    </p>
  );
}
