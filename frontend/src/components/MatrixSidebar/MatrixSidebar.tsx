import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { AlbumFile, Child } from "@/types";
import type { MatrixLocation } from "@/utils/matrixLocation";
import { albumsChronological } from "@/utils/albumChronology";
import { getAlbumPath, getItemPath } from "@/utils/albumPath";
import { peerWindow, truncateTitle } from "@/utils/matrixPeers";
import { MAX_SEARCH_QUERY_LENGTH } from "@/utils/searchUtils";
import { ABOUT_PAGES } from "../../../../shared/aboutPages";
import { MatrixThemeSwitch } from "../MatrixThemeSwitch";
import "./MatrixSidebar.css";

/**
 * Props for the MatrixSidebar component
 */
export interface MatrixSidebarProps {
  /** The album/photo the page shows (null on search, not found, …) */
  location: MatrixLocation | null;
  /** Show the links to "Om lanbilder" and the press page (PAGE-01) */
  hasAbout?: boolean;
}

interface Peers {
  parentTitle: string;
  items: Child[];
  currentId: number;
  /** Album the items belong to (their photo URLs start with its path) */
  owner: AlbumFile;
}

/** Peers of the page: an album's siblings, or a photo's album contents (Gallery 2's PeerList). */
function getPeers(location: MatrixLocation | null): Peers | null {
  if (!location) return null;
  if (location.photo) {
    const { album, photo } = location;
    return {
      parentTitle: album.metadata.albumTitle ?? "",
      items: albumsChronological(album.children),
      currentId: photo.id,
      owner: album,
    };
  }
  if (!location.parent) return null;
  const { album, parent } = location;
  return {
    parentTitle: parent.metadata.albumTitle ?? "",
    // the start page's albums keep its order (pinned ones first, then A to Z)
    items:
      (parent.metadata.breadcrumbPath ?? []).length <= 1
        ? parent.children
        : albumsChronological(parent.children),
    currentId: album.metadata.albumId,
    owner: parent,
  };
}

function peerHref(peer: Child, owner: AlbumFile): string {
  return getItemPath(peer, getAlbumPath(owner.metadata.breadcrumbPath ?? []));
}

function peerTitle(peer: Child): string {
  return peer.title || (peer.pathComponent ?? "").split("/").pop() || "";
}

/**
 * Sidebar of Gallery 2's Matrix theme (classic theme, THEME-01): search block, item links
 * (slideshow), peer list, and at the bottom the link to the modern themes. "Add Comment" is left out (operator, 2026-10-25). Spec:
 * `frontend/docs/theme-matrix.md`.
 *
 * @example
 * ```tsx
 * <MatrixSidebar location={location} />
 * ```
 */
export function MatrixSidebar({
  location,
  hasAbout = false,
}: MatrixSidebarProps) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const peers = getPeers(location);
  const currentIndex = peers
    ? peers.items.findIndex((p) => p.id === peers.currentId)
    : -1;
  const shown = peers ? peerWindow(peers.items.length, currentIndex) : [];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const q = query.trim();
    if (q !== "") navigate(`/search?q=${encodeURIComponent(q)}`);
  };

  return (
    <>
      <div className="block-search-SearchBlock gbBlock">
        <form role="search" onSubmit={handleSubmit}>
          <div>
            <input
              type="text"
              size={18}
              className="textbox"
              placeholder="Search the Gallery"
              aria-label="Search the Gallery"
              maxLength={MAX_SEARCH_QUERY_LENGTH}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div>
            <Link
              to="/search"
              className="gbAdminLink gbLink-search_SearchScan advanced"
            >
              Advanced Search
            </Link>
          </div>
        </form>
      </div>
      <div className="block-core-ItemLinks gbBlock">
        <Link
          to="/slideshow"
          className="gbAdminLink gbLink-slideshow_Slideshow"
        >
          View Slideshow
        </Link>
        <Link
          to="/slideshow-fullscreen"
          className="gbAdminLink gbLink-slideshowapplet_SlideshowApplet"
        >
          View Slideshow (Fullscreen)
        </Link>
      </div>
      {peers && shown.length > 0 && (
        <div className="block-core-PeerList gbBlock">
          <h3 className="parent">{peers.parentTitle}</h3>
          {shown.map((i, k) => {
            const peer = peers.items[i];
            const label = `${i + 1}. ${truncateTitle(peerTitle(peer))}`;
            return (
              <React.Fragment key={peer.id}>
                {k > 0 && i - shown[k - 1] > 1 && (
                  <span className="neck">...</span>
                )}
                {i === currentIndex ? (
                  <span className="current" aria-current="page">
                    {label}
                  </span>
                ) : (
                  <Link
                    to={peerHref(peer, peers.owner)}
                    title={peerTitle(peer)}
                  >
                    {label}
                  </Link>
                )}
              </React.Fragment>
            );
          })}
        </div>
      )}
      {hasAbout && (
        <div className="block-core-ItemLinks gbBlock">
          {ABOUT_PAGES.map((page) => (
            <Link key={page.path} to={page.path} className="gbAdminLink">
              {page.title}
            </Link>
          ))}
        </div>
      )}
      {/* The way out of the 2006 look (operator, 2026-10-25). On phones a second copy sits above the
          content (MatrixFrame); this sidebar copy is hidden there. */}
      <MatrixThemeSwitch />
    </>
  );
}
