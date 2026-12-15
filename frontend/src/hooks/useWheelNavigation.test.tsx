import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "@testing-library/react";
import { useWheelNavigation } from "./useWheelNavigation";

describe("useWheelNavigation (VIEW-03)", () => {
  let now = 0;
  const onNext = vi.fn();
  const onPrevious = vi.fn();

  beforeEach(() => {
    now = 1000;
    onNext.mockReset();
    onPrevious.mockReset();
    vi.spyOn(performance, "now").mockImplementation(() => now);
  });
  afterEach(() => vi.restoreAllMocks());

  /** One wheel event `after` ms after the previous one; returns it */
  function wheel(
    deltaY: number,
    after = 500,
    init: WheelEventInit = {},
    target: EventTarget = document.body
  ): WheelEvent {
    now += after;
    const e = new WheelEvent("wheel", {
      deltaY,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(e);
    return e;
  }
  const mount = (enabled = true) =>
    renderHook(() => useWheelNavigation({ enabled, onPrevious, onNext }));

  it("down goes to the next image, up to the previous, one per notch", () => {
    mount();
    expect(wheel(100).defaultPrevented).toBe(true);
    expect(onNext).toHaveBeenCalledTimes(1);
    wheel(100, 250);
    wheel(3, 250, { deltaMode: 1 }); // Firefox counts in lines
    expect(onNext).toHaveBeenCalledTimes(3);
    wheel(-100, 250);
    expect(onPrevious).toHaveBeenCalledTimes(1);
  });

  it("takes steady wheel turning at no more than one image per 200 ms", () => {
    mount();
    for (let i = 0; i < 10; i++) wheel(100, 50);
    expect(onNext).toHaveBeenCalledTimes(3);
  });

  it("a trackpad swipe with its run-out is one image", () => {
    mount();
    for (const d of [4, 12, 30, 60, 80, 70, 55, 45, 30, 20, 12, 8, 5, 3, 2, 1])
      for (let i = 0; i < 4; i++) wheel(d, 16);
    expect(onNext).toHaveBeenCalledTimes(1);
    wheel(20, 400);
    wheel(30, 16);
    expect(onNext).toHaveBeenCalledTimes(2);
  });

  it("leaves Ctrl + wheel (zoom) and sideways scrolling alone", () => {
    mount();
    expect(wheel(100, 500, { ctrlKey: true }).defaultPrevented).toBe(false);
    wheel(100, 500, { metaKey: true });
    wheel(10, 500, { deltaX: 100 });
    expect(onNext).not.toHaveBeenCalled();
  });

  it("leaves a scrollable box under the pointer alone", () => {
    mount();
    const box = document.createElement("div");
    box.style.overflowY = "auto";
    Object.defineProperty(box, "scrollHeight", { value: 300 });
    Object.defineProperty(box, "clientHeight", { value: 100 });
    document.body.appendChild(box);
    expect(wheel(100, 500, {}, box).defaultPrevented).toBe(false);
    expect(onNext).not.toHaveBeenCalled();
    box.remove();
  });

  it("does nothing while disabled", () => {
    mount(false);
    expect(wheel(100).defaultPrevented).toBe(false);
    expect(onNext).not.toHaveBeenCalled();
  });
});
