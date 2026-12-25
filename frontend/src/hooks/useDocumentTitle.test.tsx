import { beforeEach, describe, expect, it, vi } from "vitest";
import { useEffect } from "react";
import { render, renderHook } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { useDocumentTitle } from "./useDocumentTitle";
import { useMatrixLocation } from "@/hooks/useMatrixLocation";
import type { MatrixLocation } from "@/utils/matrixLocation";

vi.mock("@/hooks/useMatrixLocation", () => ({ useMatrixLocation: vi.fn() }));
vi.mock("@/hooks/useSiteMetadata", () => ({
  useSiteMetadata: () => ({ siteName: "lanbilder.se" }),
}));

type Crumb = string | [title: string, searchTitle: string];
const crumb = (c: Crumb, i: number) =>
  typeof c === "string"
    ? { id: i, title: c, path: `/${i}` }
    : { id: i, title: c[0], searchTitle: c[1], path: `/${i}` };
const name = (c: Crumb) => (typeof c === "string" ? c : c[0]);
/** The album at the end of `trail`; `photo` is the open photo's title, `file` its file name. */
function at(
  trail: Crumb[],
  photo: string | null = null,
  isLoading = false,
  file: string | null = null
) {
  const open = {
    id: 1,
    type: "GalleryPhotoItem",
    title: photo,
    pathComponent: file,
  };
  const location = {
    album: {
      metadata: {
        albumTitle: trail.length > 0 ? name(trail[trail.length - 1]) : "",
        breadcrumbPath: trail.map(crumb),
      },
      // the open photo is the second of three in its album
      children:
        photo === null ? [] : [{ ...open, id: 7 }, open, { ...open, id: 9 }],
    },
    photo: photo === null ? null : open,
  } as unknown as MatrixLocation;
  vi.mocked(useMatrixLocation).mockReturnValue({
    location: trail.length > 0 ? location : null,
    isLoading,
  });
}
const titleNow = () => {
  renderHook(() => useDocumentTitle(), { wrapper: MemoryRouter });
  return document.title;
};

describe("useDocumentTitle (SEO-02)", () => {
  beforeEach(() => {
    document.title = "before";
  });

  it("album: item, parent album, site", () => {
    at(["Home", "DreamHack", "DreamHack Summer 08", "Fredag"]);
    expect(titleNow()).toBe(
      "Fredag: bilder - DreamHack Summer 08 - lanbilder.se"
    );
  });

  it("album: the full year from the album file, where the generator set one (SEO-12)", () => {
    at(["Home", "DreamHack", ["DreamHack Winter 04", "DreamHack Winter 2004"]]);
    expect(titleNow()).toBe(
      "DreamHack Winter 2004: bilder - DreamHack - lanbilder.se"
    );
    at([
      "Home",
      "DreamHack",
      ["DreamHack Summer 08", "DreamHack Summer 2008"],
      "Fredag",
    ]);
    expect(titleNow()).toBe(
      "Fredag: bilder - DreamHack Summer 2008 - lanbilder.se"
    );
  });

  it("top-level album: no parent, the root is the site", () => {
    at(["Home", "Hazard"]);
    expect(titleNow()).toBe("Hazard: bilder - lanbilder.se");
  });

  it("photo with a title of its own: photo, its album, the album's parent, site", () => {
    at(
      ["Home", "DreamHack", "Fredag"],
      "Louie vid scenen",
      false,
      "CRW_2433.jpg"
    );
    expect(titleNow()).toBe(
      "Louie vid scenen - Fredag - DreamHack - lanbilder.se"
    );
  });

  it("photo whose title is its file name: its place in the album (SEO-12)", () => {
    at(["Home", "DreamHack", "Fredag"], "CRW_2433", false, "CRW_2433.jpg");
    expect(titleNow()).toBe("Bild 2 av 3 - Fredag - DreamHack - lanbilder.se");
    at(["Home", "DreamHack", "Fredag"], "", false, "CRW_2433.jpg");
    expect(titleNow()).toBe("Bild 2 av 3 - Fredag - DreamHack - lanbilder.se");
  });

  it("start page: the site's slogan; search and unknown pages: the site name", () => {
    at(["Home"]);
    expect(titleNow()).toBe(
      "lanbilder.se: världens största samling lanparty-bilder"
    );
    at(["Home"], "IMG_1");
    expect(titleNow()).toBe("IMG_1 - lanbilder.se");
    document.title = "before";
    at([]);
    expect(titleNow()).toBe("lanbilder.se");
  });

  it("does not repeat a title and copes with an empty one", () => {
    at(["Home", "Birdie", "Birdie"]);
    expect(titleNow()).toBe("Birdie: bilder - lanbilder.se");
    at(["Home", "Birdie", ""]);
    expect(titleNow()).toBe("Birdie - lanbilder.se");
  });

  it("leaves the title alone while the page loads", () => {
    at(["Home", "Hazard"], null, true);
    expect(titleNow()).toBe("before");
  });

  describe("the static page's structured data", () => {
    const LD = '<script type="application/ld+json" data-ld="1">{}</script>';
    const count = () =>
      document.head.querySelectorAll("script[data-ld]").length;
    const Go = ({ to }: { to: string | null }) => {
      const navigate = useNavigate();
      useEffect(() => {
        if (to) navigate(to);
      }, [to, navigate]);
      useDocumentTitle();
      return null;
    };
    beforeEach(() => {
      document.head.querySelectorAll("script").forEach((el) => el.remove());
      document.head.insertAdjacentHTML("beforeend", LD);
      // a script of another kind must never be touched
      document.head.insertAdjacentHTML(
        "beforeend",
        '<script type="application/json" id="other">{}</script>'
      );
      at(["Home", "Hazard"]);
    });

    it("stays on the page the visitor arrived on", () => {
      const { rerender } = render(
        <MemoryRouter initialEntries={["/hazard/"]}>
          <Go to={null} />
        </MemoryRouter>
      );
      rerender(
        <MemoryRouter initialEntries={["/hazard/"]}>
          <Go to={null} />
        </MemoryRouter>
      );
      expect(count()).toBe(1);
    });

    it("is removed when the visitor moves to another page, and only it", () => {
      const { rerender } = render(
        <MemoryRouter initialEntries={["/hazard/"]}>
          <Go to={null} />
        </MemoryRouter>
      );
      expect(count()).toBe(1);
      rerender(
        <MemoryRouter initialEntries={["/hazard/"]}>
          <Go to="/birdie/" />
        </MemoryRouter>
      );
      expect(count()).toBe(0);
      expect(document.getElementById("other")).not.toBeNull();
    });

    it("copes with a page that has none", () => {
      document.head
        .querySelectorAll("script[data-ld]")
        .forEach((el) => el.remove());
      const { rerender } = render(
        <MemoryRouter initialEntries={["/hazard/"]}>
          <Go to={null} />
        </MemoryRouter>
      );
      rerender(
        <MemoryRouter initialEntries={["/hazard/"]}>
          <Go to="/birdie/" />
        </MemoryRouter>
      );
      expect(count()).toBe(0);
    });
  });
});
