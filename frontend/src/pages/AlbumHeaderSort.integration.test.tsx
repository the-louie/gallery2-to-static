/**
 * Integration: the single header Sort dropdown drives the image order on an album page.
 *
 * Regression guard for the same-tab sort sync. The header dropdown and AlbumDetail both call
 * useSort('albums'); before the useLocalStorage same-tab sync they were independent states in one
 * tab, so changing the header never re-sorted the images. This renders the real App at an album
 * route and asserts that selecting a new option in the header dropdown reorders the images.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@/test-utils";
import userEvent from "@testing-library/user-event";
import App from "@/App";
import {
  findRootAlbumId,
  loadIndex,
  loadPathIndex,
  resolvePathToAlbumId,
} from "@/utils/dataLoader";
import type { AlbumFile } from "../../../backend/types";
import type { Image } from "@/types";

// jsdom can't measure VirtuosoGrid; render every item in order so the sorted order is observable.
vi.mock("react-virtuoso", () => ({
  VirtuosoGrid: ({
    data,
    itemContent,
    // drop virtuoso-only props so they are not spread onto the div
    useWindowScroll: _uws,
    listClassName,
    overscan: _o,
    increaseViewportBy: _iv,
    computeItemKey: _ck,
    ...props
  }: {
    data?: unknown[];
    itemContent: (i: number, item: unknown, ctx: unknown) => React.ReactNode;
    [k: string]: unknown;
  }) => (
    <div className={listClassName as string} {...props}>
      {(data ?? []).map((item, index) => (
        <div key={index}>{itemContent(index, item, undefined)}</div>
      ))}
    </div>
  ),
}));

vi.mock("@/hooks/useSiteMetadata", () => ({
  useSiteMetadata: vi.fn().mockReturnValue({
    siteName: "Test Gallery",
    siteDescription: "Test",
    rootAlbumId: 7,
    isLoading: false,
    error: null,
  }),
}));

vi.mock("@/utils/dataLoader", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/utils/dataLoader")>();
  return {
    ...actual,
    findRootAlbumId: vi.fn(),
    loadIndex: vi.fn(),
    loadPathIndex: vi.fn(),
    resolvePathToAlbumId: vi.fn(),
  };
});

const img = (id: number, title: string, order: number): Image => ({
  id,
  type: "GalleryPhotoItem",
  hasChildren: false,
  title,
  description: "",
  // a real title, not the file name: a file-name title is replaced by the place in the album ("Louie, bild 1 av 3")
  pathComponent: `a/img_${id}.jpg`,
  timestamp: 1000 + order,
  width: 100,
  height: 100,
  thumb_width: 50,
  thumb_height: 50,
  order,
});

const albumFile: AlbumFile = {
  metadata: {
    albumId: 42,
    albumTitle: "Louie",
    albumDescription: null,
    albumTimestamp: 0,
    ownerName: null,
  },
  // data order (order field) is Charlie, Alpha, Bravo
  children: [img(1, "Charlie", 0), img(2, "Alpha", 1), img(3, "Bravo", 2)],
};

const LAZY = { timeout: 5000 };

describe("Album header sort drives the images", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    vi.mocked(findRootAlbumId).mockResolvedValue(7);
    vi.mocked(loadPathIndex).mockResolvedValue({});
    vi.mocked(resolvePathToAlbumId).mockResolvedValue(null);
    vi.mocked(loadIndex).mockResolvedValue({
      rootAlbumId: 7,
      rootAlbumFile: "7.json",
      siteName: "Test Gallery",
      siteDescription: "Test",
      generatedAt: "2026-01-01T00:00:00Z",
      metadata: {
        rootAlbumId: 7,
        rootAlbumTitle: "Test Gallery",
        rootAlbumDescription: "Test",
        rootAlbumTimestamp: null,
      },
    });
    global.fetch = vi
      .fn()
      .mockResolvedValue({ ok: true, json: async () => albumFile } as Response);
  });

  const imageOrder = () =>
    screen
      .getAllByRole("button")
      .map((b) => b.getAttribute("aria-label") ?? b.textContent ?? "")
      .filter((t) => t === "Alpha" || t === "Bravo" || t === "Charlie");

  it("selecting a new option in the header dropdown re-sorts the images", async () => {
    const user = userEvent.setup();
    render(<App />, { initialEntries: ["/album/42"] });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Charlie" })
      ).toBeInTheDocument();
    }, LAZY);

    // default order-asc = data order
    expect(imageOrder()).toEqual(["Charlie", "Alpha", "Bravo"]);

    // the only sort control on the page is the header dropdown
    const sort = await screen.findByRole("combobox", { name: /sort by/i });
    await user.selectOptions(sort, "name-asc");

    await waitFor(() => {
      expect(imageOrder()).toEqual(["Alpha", "Bravo", "Charlie"]);
    });
  });
});
