import { decodeHtmlEntities } from "@/utils/decodeHtmlEntities";
import { websiteLead } from "../../../../shared/websiteLead";
import "./AlbumWebsite.css";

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
