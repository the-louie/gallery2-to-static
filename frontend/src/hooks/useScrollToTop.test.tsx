import { describe, expect, it, vi, beforeEach, afterEach } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { MemoryRouter, useNavigate } from "react-router-dom";
import { useScrollToTop } from "./useScrollToTop";

describe("useScrollToTop", () => {
  let scrollTo: ReturnType<typeof vi.spyOn>;
  beforeEach(() => {
    scrollTo = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  });
  afterEach(() => scrollTo.mockRestore());

  function start(path: string) {
    const { result } = renderHook(
      () => {
        useScrollToTop();
        return useNavigate();
      },
      {
        wrapper: ({ children }) => (
          <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
        ),
      }
    );
    return (to: string | number) =>
      act(
        () =>
          void (typeof to === "number"
            ? result.current(to)
            : result.current(to))
      );
  }

  it("scrolls up for a new page, not on load or Back", () => {
    const go = start("/");
    expect(scrollTo).not.toHaveBeenCalled();
    go("/om/");
    expect(scrollTo).toHaveBeenCalledExactlyOnceWith(0, 0);
    go("/om/press/");
    go("/glitched/");
    expect(scrollTo).toHaveBeenCalledTimes(3);
    go(-1);
    expect(scrollTo).toHaveBeenCalledTimes(3);
  });

  it("leaves the position alone between an album and its photos", () => {
    const go = start("/glitched/2026/");
    go("/glitched/2026/photo_1");
    go("/glitched/2026/photo_2");
    go("/glitched/2026/");
    expect(scrollTo).not.toHaveBeenCalled();
  });
});
