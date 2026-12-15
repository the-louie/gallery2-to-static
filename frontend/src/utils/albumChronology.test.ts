import { describe, expect, it } from "vitest";
import { albumsChronological } from "./albumChronology";

const album = (
  title: string,
  order: number | null,
  timestamp: number | null = 100
) => ({ type: "GalleryAlbumItem" as const, title, order, timestamp });
const titles = (list: Array<{ title: string }>) => list.map((c) => c.title);

describe("albumsChronological", () => {
  it("follows Gallery 2's order, not the title or the import date", () => {
    expect(
      titles(
        albumsChronological([
          album("DreamHack 00", 102, 30),
          album("DreamHack 01", 103, 10),
          album("DreamHack 97", 100, 20),
          album("DreamHack 99", 101, 30),
          album("Dreamhack GBG 09", 12111, 90),
        ])
      )
    ).toEqual([
      "DreamHack 97",
      "DreamHack 99",
      "DreamHack 00",
      "DreamHack 01",
      "Dreamhack GBG 09",
    ]);
  });

  it("puts albums without an order in by their date, undated ones last", () => {
    expect(
      titles(
        albumsChronological([
          album("no date", null, null),
          album("2026", null, 2026),
          album("2007", null, 2007),
          album("2008", 2, 2008),
          album("2006", 1, 2006),
          album("2025", null, 2025),
        ])
      )
    ).toEqual(["2006", "2007", "2008", "2025", "2026", "no date"]);
  });

  it("leaves the photos after the albums, in their own order", () => {
    const photo = (title: string, order: number) => ({
      type: "GalleryPhotoItem" as const,
      title,
      order,
      timestamp: 1,
    });
    const items = [album("b", 2), album("a", 1), photo("y", 9), photo("x", 3)];
    expect(titles(albumsChronological(items))).toEqual(["a", "b", "y", "x"]);
    expect(titles(items)).toEqual(["b", "a", "y", "x"]);
  });
});
