import { describe, expect, it } from "vitest";
import { render, screen } from "@/test-utils";
import { AlbumWebsite } from "./AlbumWebsite";

describe("AlbumWebsite (WEB-01)", () => {
  it("is one link with the album's name; only the address is styled as a link", () => {
    render(
      <AlbumWebsite
        title="Glitched"
        url="https://glitched.se/sv/"
        className="d"
      />
    );
    const link = screen.getByRole("link", {
      name: "Läs mer om Glitched här: https://glitched.se/sv/",
    });
    expect(link).toHaveAttribute("href", "https://glitched.se/sv/");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    expect(link.querySelector(".album-website-url")).toHaveTextContent(
      /^https:\/\/glitched\.se\/sv\/$/
    );
  });

  it.each([undefined, null, "", "javascript:alert(1)"])(
    "shows nothing for %s",
    (url) => {
      const { container } = render(
        <AlbumWebsite title="X" url={url} className="d" />
      );
      expect(container.querySelector(".album-website")).toBeNull();
    }
  );
});
