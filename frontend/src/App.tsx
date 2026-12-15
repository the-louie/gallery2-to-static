import { Suspense, lazy } from "react";
import { Routes, Route } from "react-router-dom";
import { Layout } from "./components/Layout";
import { PageLoader } from "./components/PageLoader";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { FilterProvider } from "./contexts/FilterContext";
import { ViewAbortProvider } from "./contexts/ViewAbortContext";
import { SortControlProvider } from "./contexts/SortControlContext";
import { useWebVitals } from "./hooks/useWebVitals";
import { ABOUT_PAGES } from "../../shared/aboutPages";

// Lazy load page components for code splitting
const HomePage = lazy(() =>
  import("./pages/HomePage").then((module) => ({ default: module.HomePage }))
);
const AlbumDetailPage = lazy(() =>
  import("./pages/AlbumDetailPage").then((module) => ({
    default: module.AlbumDetailPage,
  }))
);
const ImageDetailPage = lazy(() =>
  import("./pages/ImageDetailPage").then((module) => ({
    default: module.ImageDetailPage,
  }))
);
const SearchResultsPage = lazy(() =>
  import("./pages/SearchResultsPage").then((module) => ({
    default: module.SearchResultsPage,
  }))
);
const NotFoundPage = lazy(() =>
  import("./pages/NotFoundPage").then((module) => ({
    default: module.NotFoundPage,
  }))
);
const PathResolverPage = lazy(() =>
  import("./pages/PathResolverPage").then((module) => ({
    default: module.PathResolverPage,
  }))
);
const PlaceholderPage = lazy(() =>
  import("./pages/PlaceholderPage").then((module) => ({
    default: module.PlaceholderPage,
  }))
);
const AboutPage = lazy(() =>
  import("./pages/AboutPage").then((module) => ({
    default: module.AboutPage,
  }))
);
const LegacyRedirectPage = lazy(() =>
  import("./pages/LegacyRedirectPage").then((module) => ({
    default: module.LegacyRedirectPage,
  }))
);

/**
 * App Component
 *
 * Main application component that sets up routing. Uses React Router v6
 * with BrowserRouter (clean path URLs, URL-01; set up in main.tsx).
 *
 * Routes:
 * - `/` - Home page (root album)
 * - `/search` - Search results
 * - `/not-found` - 404 page
 * - `/album/:albumId/image/:imageId` - Image detail (ID-based)
 * - `/album/:id` - Album detail (ID-based, legacy)
 * - `/image/:id` - Image detail (legacy)
 * - `/om/`, `/om/press/` - "Om lanbilder" and the logos/press page (PAGE-01)
 * - `/v/*`, `/main.php` - Old Gallery 2 URLs, redirected (URL-02)
 * - `/*` - Path-based album/image (e.g. /albums/photos, /albums/photos/image/123)
 * - `*` - 404 Not Found page
 *
 * Note: The hierarchical route `/album/:albumId/image/:imageId` should be defined before
 * the simpler `/album/:id` route to ensure proper matching, but React Router v6 matches
 * more specific routes first, so ordering doesn't matter here.
 *
 * @returns React component
 */
function App() {
  // Monitor Web Vitals for performance tracking
  useWebVitals();

  return (
    <FilterProvider>
      <OfflineIndicator />
      <ViewAbortProvider>
        <SortControlProvider>
          <Layout>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/search" element={<SearchResultsPage />} />
                <Route
                  path="/rss"
                  element={<PlaceholderPage title="RSS Feed" />}
                />
                <Route
                  path="/slideshow"
                  element={<PlaceholderPage title="Slideshow" />}
                />
                <Route
                  path="/slideshow-fullscreen"
                  element={<PlaceholderPage title="Slideshow (Fullscreen)" />}
                />
                <Route path="/not-found" element={<NotFoundPage />} />
                {ABOUT_PAGES.map((page) => (
                  <Route
                    key={page.path}
                    path={page.path}
                    element={<AboutPage key={page.path} page={page} />}
                  />
                ))}
                <Route path="/v/*" element={<LegacyRedirectPage />} />
                <Route path="/main.php" element={<LegacyRedirectPage />} />
                <Route
                  path="/album/:albumId/image/:imageId"
                  element={<ImageDetailPage />}
                />
                <Route path="/album/:id" element={<AlbumDetailPage />} />
                <Route path="/image/:id" element={<ImageDetailPage />} />
                <Route path="/*" element={<PathResolverPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </Layout>
        </SortControlProvider>
      </ViewAbortProvider>
    </FilterProvider>
  );
}

export default App;
