import React, { useLayoutEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useMatrixLocation } from '@/hooks/useMatrixLocation';
import { useSiteMetadata } from '@/hooks/useSiteMetadata';
import { withTrailingSlash } from '@/utils/albumPath';
import { MatrixSidebar } from '../MatrixSidebar';
import { MatrixThemeSwitch } from '../MatrixThemeSwitch';
import xhtmlBadge from '@/assets/matrix/xhtml10.png';
import galleryBadge from '@/assets/matrix/gallery.gif';
import unpossibleBadge from '@/assets/matrix/g2-unpossible.png';
import { LOGO_SITE_NAME } from '../../config/logo';
import { ABOUT_PAGES, aboutPageAt } from '../../../../shared/aboutPages';
import logoIcon from '@/assets/logo/icon.svg';
import './MatrixFrame.css';

/**
 * Props for the MatrixFrame component
 */
export interface MatrixFrameProps {
  /** The page: album or photo content, search results, … */
  children: React.ReactNode;
}

interface Crumb {
  title: string;
  path: string | null;
}

/**
 * The page frame of Gallery 2's Matrix theme as lanbilder.se ran it in 2006 (classic theme,
 * THEME-01; spec `frontend/docs/theme-matrix.md`): nav bar with the breadcrumb, sidebar (MatrixSidebar),
 * content column, footer badges. The breadcrumb comes from the URL (useMatrixLocation), so pages
 * render only their content. Class names follow Gallery 2's (`gsNavBar`, `gbBreadCrumb`, …) so the
 * CSS reads against `docs/orig-page/2006/matrix-theme.css`.
 *
 * @example
 * ```tsx
 * <MatrixFrame>{page}</MatrixFrame>
 * ```
 */
export function MatrixFrame({ children }: MatrixFrameProps) {
  const { pathname } = useLocation();
  const { location } = useMatrixLocation(pathname);
  const { siteName } = useSiteMetadata();

  const rootTitle = siteName || import.meta.env.VITE_SITE_NAME || 'Gallery';
  const trail: Crumb[] = (location?.album.metadata.breadcrumbPath ?? []).map((item, i) => ({
    title: i === 0 ? rootTitle : item.title,
    path: withTrailingSlash(item.path),
  }));
  if (trail.length === 0) trail.push({ title: rootTitle, path: '/' });
  if (location?.photo) trail.push({ title: location.photo.title ?? '', path: null });
  // "Om lanbilder" and the press page below it (PAGE-01)
  const aboutPage = aboutPageAt(pathname);
  if (aboutPage) trail.push(...ABOUT_PAGES.filter((p) => aboutPage.path.startsWith(p.path)).map((p) => ({ title: p.title, path: p.path })));
  // On an album or photo the last crumb is the page itself: text, not a link. Other pages (search,
  // not found) keep the root as a link back.
  const isAlbumPage = location !== null || aboutPage !== null || pathname === '/';
  const crumbs = trail.map((c, i) => (isAlbumPage && i === trail.length - 1 ? { ...c, path: null } : c));

  // Phones: the theme selector shares the breadcrumb row. When the breadcrumb grows past the row, drop
  // its "Theme:" label to give the breadcrumb ~45px back (operator, 2026-11-22). Pure CSS can't tell
  // "doesn't fit", so measure: with the label shown, is the breadcrumb clipped? If so, add the class
  // that hides the label (CSS scopes both the selector and the label-drop to the phone breakpoint).
  const navBarRef = useRef<HTMLDivElement>(null);
  const crumbKey = crumbs.map((c) => c.title).join(' » ');
  useLayoutEffect(() => {
    const nav = navBarRef.current;
    const bc = nav?.querySelector<HTMLElement>('.block-core-BreadCrumb');
    if (!nav || !bc) return;
    const update = () => {
      nav.classList.remove('gsNavBar--tight'); // measure with the label shown (reading reflows)
      if (bc.scrollWidth > bc.clientWidth) nav.classList.add('gsNavBar--tight');
    };
    update();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(update);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [crumbKey]);

  // The banner slot above the nav bar, where lanbilder.se had its ad in 2006 (BANNER-01): set at build
  const banner = import.meta.env.VITE_BANNER_SRC && import.meta.env.VITE_BANNER_HREF ? {
    src: import.meta.env.VITE_BANNER_SRC,
    src2x: import.meta.env.VITE_BANNER_SRC_2X,
    small: import.meta.env.VITE_BANNER_SRC_SMALL,
    small2x: import.meta.env.VITE_BANNER_SRC_SMALL_2X,
    large: import.meta.env.VITE_BANNER_SRC_LARGE,
    large2x: import.meta.env.VITE_BANNER_SRC_LARGE_2X,
    href: import.meta.env.VITE_BANNER_HREF,
    alt: import.meta.env.VITE_BANNER_ALT ?? '',
  } : null;

  const icon = rootTitle === LOGO_SITE_NAME && (
    <img className="gsLogoIcon" src={logoIcon} alt="" width={16} height={16} />
  );

  return (
    <div id="gallery" className="g2-matrix">
      {banner && (
        <div id="gsHeader" className="gsHeader">
          <a href={banner.href} target="_blank" rel="noopener noreferrer">
            <picture>
              {banner.small && (
                <source media="(max-width: 759px)" srcSet={banner.small2x ? `${banner.small}, ${banner.small2x} 2x` : banner.small} />
              )}
              {banner.large && (
                <source media="(min-width: 1024px)" srcSet={banner.large2x ? `${banner.large}, ${banner.large2x} 2x` : banner.large} />
              )}
              <img src={banner.src} srcSet={banner.src2x ? `${banner.src}, ${banner.src2x} 2x` : undefined} alt={banner.alt} />
            </picture>
          </a>
        </div>
      )}
      <div className="gsNavBar gcBorder1" ref={navBarRef}>
        <div className="gbBreadCrumb">
          <nav className="block-core-BreadCrumb" aria-label="Breadcrumb">
            {/* Gallery 2's markup had whitespace between the crumbs: a space before each » */}
            {crumbs.map((c, i) => (
              <React.Fragment key={c.path ?? 'current'}>
                {i > 0 && ' '}
                {c.path !== null ? (
                  <Link to={c.path} className={`BreadCrumb-${i + 1}`}>
                    {i === 0 && icon}
                    {c.title}
                  </Link>
                ) : (
                  <span className={`BreadCrumb-${i + 1}`} aria-current="page">
                    {i === 0 && icon}
                    {c.title}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        </div>
        {/* Phones only (MatrixFrame.css): the theme selector on the breadcrumb row (just below the
            banner), right-aligned, so a visitor can leave the classic look without scrolling past the
            content and the whole sidebar (operator, 2026-11-22). The sidebar keeps its own copy on
            desktop; one shows per breakpoint. */}
        <MatrixThemeSwitch className="gsThemeSwitchTop" />
      </div>
      <div className="gsColumns">
        <div className="gsSidebarCol">
          <aside className="gsSidebar gcBorder1" aria-label="Gallery navigation">
            <MatrixSidebar location={location} hasAbout={rootTitle === LOGO_SITE_NAME} />
          </aside>
        </div>
        <main id="main-content" className="gsContent gcBorder1" tabIndex={-1}>
          {children}
        </main>
      </div>
      <footer className="gsFooter">
        <img src={xhtmlBadge} alt="XHTML 1.0" width={80} height={15} />
        <a href="https://sourceforge.net/projects/gallery/" rel="noopener noreferrer">
          <img src={galleryBadge} alt="Gallery 2.0" title="Gallery 2.0" width={80} height={15} />
        </a>
        <img src={unpossibleBadge} alt="G2.0: Unpossible!" title="G2.0: Unpossible!" width={80} height={15} />
      </footer>
    </div>
  );
}
