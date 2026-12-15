import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent } from "@testing-library/react";
import { axe } from "vitest-axe";
import { render, screen } from "@/test-utils";
import { FeaturedAlbumCard } from "./FeaturedAlbumCard";
import { useAlbumData } from "@/hooks/useAlbumData";
import { mockAlbum } from "@/__mocks__/mockData";
import type { Album, AlbumMetadata } from "@/types";

vi.mock("@/hooks/useAlbumData", () => ({ useAlbumData: vi.fn() }));

const album = {
  ...mockAlbum,
  id: 5,
  title: "Glitched",
  path: "/glitched",
  description: "Short...",
  summary: "",
  ownerName: "Glitched",
  timestamp: 1749772800,
  totalDescendantImageCount: 141,
  highlightImageUrl: "glitched/a b.jpg",
} as Album;
const sub = (id: number) =>
  ({
    ...mockAlbum,
    id,
    title: `Sub ${id}`,
    path: `/glitched/s${id}`,
    timestamp: id,
  }) as Album;

describe("FeaturedAlbumCard (VIEW-06)", () => {
  beforeEach(() => {
    vi.mocked(useAlbumData).mockReturnValue({
      data: [],
      metadata: {
        albumDescription: "The whole text of the album",
      } as AlbumMetadata,
      isLoading: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it("links the title to the album, with the album's full description and facts", async () => {
    const { container } = render(
      <FeaturedAlbumCard album={album} subalbums={[]} wide />
    );
    expect(screen.getByRole("link", { name: "Glitched" })).toHaveAttribute(
      "href",
      "/glitched/"
    );
    expect(screen.getByText("The whole text of the album")).toBeInTheDocument();
    expect(screen.getByText("141 images")).toBeInTheDocument();
    // the owner is the album's name: not said twice
    expect(screen.getAllByText("Glitched")).toHaveLength(1);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("shows the 1024px copy, then the original, then no picture", () => {
    const { container } = render(
      <FeaturedAlbumCard album={album} subalbums={[]} />
    );
    const img = () => container.querySelector("img");
    expect(img()).toHaveAttribute("src", "/g2data/resized/glitched/a%20b.jpg");
    fireEvent.error(img()!);
    expect(img()).toHaveAttribute("src", "/g2data/albums/glitched/a%20b.jpg");
    fireEvent.error(img()!);
    expect(img()).toBeNull();
  });

  it.each([
    [true, 8, "3 more"],
    [false, 4, "7 more"],
  ])("wide=%s links the %i latest sub-albums, oldest of them first, and counts the rest", (wide, shown, more) => {
    render(
      <FeaturedAlbumCard
        album={album}
        subalbums={Array.from({ length: 11 }, (_, i) => sub(i + 1))}
        wide={wide}
      />
    );
    expect(screen.getByRole("link", { name: "Sub 11" })).toHaveAttribute(
      "href",
      "/glitched/s11/"
    );
    expect(screen.getAllByRole("link", { name: /^Sub / })).toHaveLength(shown);
    expect(screen.getAllByRole("link", { name: /^Sub / })[0]).toHaveTextContent(
      `Sub ${12 - shown}`
    );
    expect(screen.getByRole("link", { name: more })).toHaveAttribute(
      "href",
      "/glitched/"
    );
  });
});
