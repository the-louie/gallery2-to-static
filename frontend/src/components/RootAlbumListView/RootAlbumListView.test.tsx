/**
 * Tests for RootAlbumListView component
 */

import { describe, it, expect, vi, beforeEach } from "vitest";
import { DataLoadError } from "@/utils/dataLoader";
import { render, screen } from "@/test-utils";
import userEvent from "@testing-library/user-event";
import { RootAlbumListView } from "./RootAlbumListView";
import { FilterProvider } from "@/contexts/FilterContext";
import { mockAlbums, mockAlbum } from "@/__mocks__/mockData";
import type { Child, Album } from "@/types";
import * as useAlbumDataHook from "@/hooks/useAlbumData";
import * as useSubalbumsMapHook from "@/hooks/useSubalbumsMap";

vi.mock("@/hooks/useAlbumData", () => ({ useAlbumData: vi.fn() }));
vi.mock("@/hooks/useSubalbumsMap", () => ({ useSubalbumsMap: vi.fn() }));
vi.mock("@/hooks/useSort", () => ({
  useSort: vi.fn(() => ({ option: "order-asc" as const, setOption: vi.fn() })),
}));
vi.mock("@/hooks/useScrollPosition", () => ({
  useScrollPosition: vi.fn(() => ({
    scrollTop: 0,
    setScrollTop: vi.fn(),
    saveScrollPosition: vi.fn(),
    clearScrollPosition: vi.fn(),
  })),
}));

const mockUseAlbumData = vi.mocked(useAlbumDataHook.useAlbumData);
const mockUseSubalbumsMap = vi.mocked(useSubalbumsMapHook.useSubalbumsMap);

function renderWithProviders(ui: React.ReactElement) {
  return render(<FilterProvider>{ui}</FilterProvider>);
}

describe("RootAlbumListView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseSubalbumsMap.mockReturnValue({
      subalbumsMap: new Map(),
      isLoading: false,
      error: null,
    });
  });

  it("shows loading skeleton when loading", () => {
    mockUseAlbumData.mockReturnValue({
      data: null,
      metadata: null,
      isLoading: true,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(screen.getByLabelText(/loading albums/i)).toBeInTheDocument();
  });

  it("shows error and Retry when load fails", async () => {
    const refetch = vi.fn();
    mockUseAlbumData.mockReturnValue({
      data: null,
      metadata: null,
      isLoading: false,
      error: new DataLoadError("Load failed", "NETWORK_ERROR"),
      refetch,
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(screen.getByText(/error loading albums/i)).toBeInTheDocument();
    expect(screen.getByText(/Load failed/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: /retry/i }));
    expect(refetch).toHaveBeenCalled();
  });

  it("shows empty state when no albums", () => {
    mockUseAlbumData.mockReturnValue({
      data: [] as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(screen.getByText(/no albums found/i)).toBeInTheDocument();
  });

  it("renders list of albums when data loaded", () => {
    mockUseAlbumData.mockReturnValue({
      data: mockAlbums as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(
      screen.getByRole("region", { name: /root albums/i })
    ).toBeInTheDocument();
    expect(screen.getByText("Test Album")).toBeInTheDocument();
    expect(screen.getByText("Parent Album")).toBeInTheDocument();
  });

  it("renders root albums alphabetically (A→Z), ignoring the backend recency order", () => {
    // The root list is always alphabetical and has no reorder control; the backend `order` field
    // (recency) must NOT influence it.
    const mk = (id: number, title: string, order: number): Album => ({
      ...mockAlbum,
      id,
      title,
      path: `/${title.toLowerCase()}`,
      hasChildren: false,
      order,
    });
    mockUseAlbumData.mockReturnValue({
      data: [mk(1, "Gamma", 0), mk(2, "Alpha", 1), mk(3, "Beta", 2)] as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    const { container } = renderWithProviders(
      <RootAlbumListView albumId={7} />
    );
    const titles = Array.from(
      container.querySelectorAll('[id^="root-album-title-"]')
    ).map((el) => el.textContent);
    expect(titles).toEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("pins Internationella then Demoparties first, then Swedish A→Z", () => {
    const mk = (id: number, title: string): Album => ({
      ...mockAlbum,
      id,
      title,
      path: `/${id}`,
      hasChildren: false,
    });
    mockUseAlbumData.mockReturnValue({
      data: [
        mk(1, "Zebra"),
        mk(2, "Demoparties"),
        mk(3, "Alpha"),
        mk(4, "Internationella"),
      ] as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    const { container } = renderWithProviders(
      <RootAlbumListView albumId={7} />
    );
    const titles = Array.from(
      container.querySelectorAll('[id^="root-album-title-"]')
    ).map((el) => el.textContent);
    expect(titles).toEqual([
      "Internationella",
      "Demoparties",
      "Alpha",
      "Zebra",
    ]);
  });

  it("FEATURED-01: shows featured albums in a top Featured section AND in their normal place", () => {
    const mk = (id: number, title: string, featured: boolean): Album => ({
      ...mockAlbum,
      id,
      title,
      path: `/${title.toLowerCase()}`,
      hasChildren: false,
      order: id,
      featured,
    });
    mockUseAlbumData.mockReturnValue({
      data: [
        mk(1, "Alpha", false),
        mk(2, "Glitched", true),
        mk(3, "Beta", false),
      ] as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    const { container } = renderWithProviders(
      <RootAlbumListView albumId={7} />
    );

    const section = container.querySelector(".root-featured");
    expect(section).not.toBeNull();
    expect(section!.querySelector(".root-section-title")?.textContent).toBe(
      "Featured"
    );
    const featTitles = Array.from(
      section!.querySelectorAll(".featured-album-title")
    ).map((e) => e.textContent);
    expect(featTitles).toEqual(["Glitched"]);

    // the main list still shows every album, including the featured one, in its normal alphabetical spot
    const main = container.querySelector(
      ".root-album-list-view-list"
    );
    const mainTitles = Array.from(
      main!.querySelectorAll(".root-album-list-block-title")
    ).map((e) => e.textContent);
    expect(mainTitles).toEqual(["Alpha", "Beta", "Glitched"]);
    expect(
      screen.getByRole("heading", { name: "Albums" })
    ).toBeInTheDocument();
  });

  it.each([
    [1, [true]],
    [2, [false, false]],
    [3, [true, false, false]],
  ])("VIEW-06: %i featured albums fill the row", (count, wide) => {
    mockUseAlbumData.mockReturnValue({
      data: Array.from({ length: count }, (_, i) => ({
        ...mockAlbum,
        id: i + 1,
        title: `Album ${i + 1}`,
        path: `/a${i + 1}`,
        hasChildren: false,
        featured: true,
      })) as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
    const { container } = renderWithProviders(
      <RootAlbumListView albumId={7} />
    );
    expect(
      [...container.querySelectorAll(".featured-album")].map((e) =>
        e.classList.contains("featured-album-wide")
      )
    ).toEqual(wide);
  });

  it("applies filter and sort via context", () => {
    mockUseAlbumData.mockReturnValue({
      data: mockAlbums as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    // SortDropdown is now in Layout header, not in this component
    expect(screen.getByText("Test Album")).toBeInTheDocument();
  });

  it("renders album list without root intro (title/description shown in header)", () => {
    mockUseAlbumData.mockReturnValue({
      data: mockAlbums as Child[],
      metadata: {
        albumId: 7,
        albumTitle: "My Gallery",
        albumDescription: "Welcome to the gallery.",
        albumTimestamp: null,
        ownerName: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(screen.getByText("Test Album")).toBeInTheDocument();
    expect(screen.getByText("Parent Album")).toBeInTheDocument();
  });

  it("renders album list when metadata has no description", () => {
    mockUseAlbumData.mockReturnValue({
      data: mockAlbums as Child[],
      metadata: {
        albumId: 7,
        albumTitle: "Gallery Home",
        albumDescription: null,
        albumTimestamp: null,
        ownerName: null,
      },
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(screen.getByText("Test Album")).toBeInTheDocument();
  });

  it("renders album list when metadata is null", () => {
    mockUseAlbumData.mockReturnValue({
      data: mockAlbums as Child[],
      metadata: null,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });

    renderWithProviders(<RootAlbumListView albumId={7} />);
    expect(screen.getByText("Test Album")).toBeInTheDocument();
  });
});
