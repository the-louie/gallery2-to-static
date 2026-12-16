import { describe, expect, it, vi } from "vitest";
import { axe } from "vitest-axe";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@/test-utils";
import { AboutPage } from "./AboutPage";
import {
  ABOUT_PAGE,
  ABOUT_PAGES,
  aboutPageAt,
  inlineParts,
  LINK_SNIPPETS,
  PRESS_PAGE,
} from "../../../shared/aboutPages";

describe("AboutPage (PAGE-01)", () => {
  it("shows the history, its pictures with credit, and links to the press page", () => {
    render(<AboutPage page={ABOUT_PAGE} />);
    expect(
      screen.getByRole("heading", { level: 1, name: "Om lanbilder" })
    ).toBeInTheDocument();
    expect(
      screen.getByText(/gEA, DreamHack Summer 02. Foto: Hulta/)
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "Logotyper och press" })
    ).toHaveAttribute("href", "/om/press/");
    expect(
      document.querySelector('link[rel="canonical"]')?.getAttribute("href")
    ).toMatch(/\/om\/$/);
  });

  it("offers every logo as SVG and the large ones as PNG", () => {
    render(<AboutPage page={PRESS_PAGE} />);
    expect(screen.getAllByRole("link", { name: /, SVG$/ })).toHaveLength(12);
    const png = screen.getAllByRole("link", { name: /, PNG$/ });
    expect(png).toHaveLength(8);
    for (const a of png) expect(a.getAttribute("href")).toMatch(/\.png/);
  });

  it("copies the code for a link", async () => {
    const user = userEvent.setup();
    const write = vi.spyOn(navigator.clipboard, "writeText");
    render(<AboutPage page={PRESS_PAGE} />);
    await user.click(
      screen.getAllByRole("button", { name: "Kopiera koden" })[0]
    );
    expect(write).toHaveBeenCalledWith(LINK_SNIPPETS[0].html);
    expect(await screen.findByText("Kopierad")).toBeInTheDocument();
  });

  it.each(ABOUT_PAGES.map((p) => [p.path, p] as const))(
    "%s has no accessibility violations",
    async (_path, page) => {
      const { container } = render(<AboutPage page={page} />);
      expect((await axe(container)).violations).toEqual([]);
    }
  );
});

describe("aboutPages", () => {
  it("finds a page with and without the trailing slash", () => {
    expect(aboutPageAt("/om")).toBe(ABOUT_PAGE);
    expect(aboutPageAt("/om/press/")).toBe(PRESS_PAGE);
    expect(aboutPageAt("/om/annat/")).toBeNull();
    expect(aboutPageAt("/")).toBeNull();
  });

  it("splits a text at its links", () => {
    expect(inlineParts("se [RW-LAN](/rw-lan/) här")).toEqual([
      "se ",
      { label: "RW-LAN", href: "/rw-lan/" },
      " här",
    ]);
  });
});
