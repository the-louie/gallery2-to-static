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

const crumb = (title: string, i: number) => ({ id: i, title, path: `/${i}` });
function at(trail: string[], photo: string | null = null, isLoading = false) {
  const location = {
    album: {
      metadata: {
        albumTitle: trail[trail.length - 1],
        breadcrumbPath: trail.map(crumb),
      },
      children: [],
    },
    photo: photo === null ? null : { id: 1, title: photo },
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
    expect(titleNow()).toBe("Fredag - DreamHack Summer 08 - lanbilder.se");
  });

  it("top-level album: no parent, the root is the site", () => {
    at(["Home", "Hazard"]);
    expect(titleNow()).toBe("Hazard - lanbilder.se");
  });

  it("photo: photo, its album, site", () => {
    at(["Home", "DreamHack", "Fredag"], "CRW_2433");
    expect(titleNow()).toBe("CRW_2433 - Fredag - lanbilder.se");
  });

  it("root, search and unknown pages: the site name", () => {
    at(["Home"]);
    expect(titleNow()).toBe("lanbilder.se");
    document.title = "before";
    at([]);
    expect(titleNow()).toBe("lanbilder.se");
  });

  it("does not repeat a title and copes with an empty one", () => {
    at(["Home", "Birdie", "Birdie"]);
    expect(titleNow()).toBe("Birdie - lanbilder.se");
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
