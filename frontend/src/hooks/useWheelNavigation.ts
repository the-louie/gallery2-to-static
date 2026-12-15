/**
 * Scroll wheel steps through images (VIEW-03): up = previous, down = next, while `enabled`.
 *
 * One mouse notch is one image. A trackpad sends many small events for one swipe, and goes on sending
 * after the fingers left it, so a swipe also counts as one image. Ctrl/Cmd + wheel is left to the
 * zoom, and a scrollable box under the pointer (a long description) keeps its own scrolling.
 */
import { useEffect, useRef } from "react";

export interface UseWheelNavigationOptions {
  enabled: boolean;
  onPrevious?: () => void;
  onNext?: () => void;
}

/** Wheel distance (px) that makes a step; a mouse notch is 100 or more, trackpad events are smaller */
const STEP_PX = 40;
/** A pause this long ends a swipe */
const GESTURE_GAP_MS = 180;
/** Least time between two steps */
const MIN_STEP_MS = 200;
/** Trackpads send an event per frame (about 16 ms); mouse notches are further apart */
const NOTCH_GAP_MS = 30;

function isInScrollableBox(target: EventTarget | null): boolean {
  let el = target instanceof Element ? target : null;
  for (; el && el !== document.body; el = el.parentElement) {
    if (
      el.scrollHeight > el.clientHeight + 1 &&
      /auto|scroll/.test(getComputedStyle(el).overflowY)
    )
      return true;
  }
  return false;
}

export function useWheelNavigation({
  enabled,
  onPrevious,
  onNext,
}: UseWheelNavigationOptions): void {
  // Kept across re-subscriptions: every step changes the callbacks
  const gestureRef = useRef({
    sum: 0,
    lastEvent: -Infinity,
    lastStep: -Infinity,
    stepped: false,
  });

  useEffect(() => {
    if (!enabled) return;
    const onWheel = (e: WheelEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.deltaY === 0 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      if (isInScrollableBox(e.target)) return;
      e.preventDefault();

      const unit = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 800 : 1;
      const delta = e.deltaY * unit;
      const now = performance.now();
      const g = gestureRef.current;
      const gap = now - g.lastEvent;
      g.lastEvent = now;
      if (gap > GESTURE_GAP_MS || Math.sign(delta) !== Math.sign(g.sum)) {
        g.sum = 0;
        g.stepped = false;
      }
      g.sum += delta;

      const isNotch = Math.abs(delta) >= STEP_PX && gap >= NOTCH_GAP_MS;
      if (Math.abs(g.sum) < STEP_PX) return;
      if (g.stepped && !isNotch) return;
      if (now - g.lastStep < MIN_STEP_MS) return;
      g.stepped = true;
      g.lastStep = now;
      if (delta > 0) onNext?.();
      else onPrevious?.();
    };
    document.addEventListener("wheel", onWheel, { passive: false });
    return () => document.removeEventListener("wheel", onWheel);
  }, [enabled, onPrevious, onNext]);
}
