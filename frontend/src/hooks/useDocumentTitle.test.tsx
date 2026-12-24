import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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
    expect(titleNow()).toBe("Birdie - lanbilder.se");
    at(["Home", "Birdie", ""]);
    expect(titleNow()).toBe("Birdie - lanbilder.se");
  });

  it("leaves the title alone while the page loads", () => {
    at(["Home", "Hazard"], null, true);
    expect(titleNow()).toBe("before");
  });
});
