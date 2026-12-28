import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  canReloadForModuleLoadError,
  reloadForModuleLoadError,
  MODULE_RELOAD_GUARD_MS,
  MODULE_RELOAD_KEY,
  MODULE_RELOAD_MAX,
} from './moduleLoadReload';

const CHUNK_ERROR = new Error(
  'Failed to fetch dynamically imported module: https://example.com/assets/js/HomePage-abc.js'
);
const NOW = 1_800_000_000_000;

describe('moduleLoadReload', () => {
  const original = window.location;
  let reload: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    window.sessionStorage.clear();
    reload = vi.fn();
    Object.defineProperty(window, 'location', {
      configurable: true,
      value: { ...original, reload },
    });
  });

  afterEach(() => {
    Object.defineProperty(window, 'location', { configurable: true, value: original });
    vi.restoreAllMocks();
  });

  it('reloads for a failed code-file load and writes count and time first', () => {
    expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
    expect(window.sessionStorage.getItem(MODULE_RELOAD_KEY)).toBe(`1:${NOW}`);
  });

  it('reloads for a style sheet that could not be preloaded', () => {
    const css = new Error('Unable to preload CSS for https://example.com/assets/css/A-abc.css');
    expect(reloadForModuleLoadError(css, NOW)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload for any other error, and leaves no mark', () => {
    expect(reloadForModuleLoadError(new Error('Test error'), NOW)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(MODULE_RELOAD_KEY)).toBeNull();
  });

  it('does not reload a second time inside the guard time', () => {
    reloadForModuleLoadError(CHUNK_ERROR, NOW);
    // boundary: one millisecond before the guard time ends
    expect(reloadForModuleLoadError(CHUNK_ERROR, NOW + MODULE_RELOAD_GUARD_MS - 1)).toBe(false);
    expect(reload).toHaveBeenCalledTimes(1);
    // the mark still holds the first reload, so the guard time is not pushed forward
    expect(window.sessionStorage.getItem(MODULE_RELOAD_KEY)).toBe(`1:${NOW}`);
  });

  it('reloads again exactly when the guard time has passed, and counts it', () => {
    reloadForModuleLoadError(CHUNK_ERROR, NOW);
    const later = NOW + MODULE_RELOAD_GUARD_MS;
    expect(reloadForModuleLoadError(CHUNK_ERROR, later)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(2);
    expect(window.sessionStorage.getItem(MODULE_RELOAD_KEY)).toBe(`2:${later}`);
  });

  it('stops for good after the highest number of reloads in one tab, however long the waits', () => {
    // a file that fails 61 s after every load: without the count this is one reload a minute for ever
    let now = NOW;
    for (let load = 0; load < 60; load += 1) {
      reloadForModuleLoadError(CHUNK_ERROR, now);
      now += MODULE_RELOAD_GUARD_MS + 1000;
    }
    expect(reload).toHaveBeenCalledTimes(MODULE_RELOAD_MAX);
    expect(canReloadForModuleLoadError(CHUNK_ERROR, now + 24 * 3600 * 1000)).toBe(false);
  });

  it('allows the last reload at one below the highest count and none at the highest', () => {
    const old = NOW - MODULE_RELOAD_GUARD_MS;
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, `${MODULE_RELOAD_MAX - 1}:${old}`);
    expect(canReloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(true);
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, `${MODULE_RELOAD_MAX}:${old}`);
    expect(canReloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
  });

  it('does not reload when the clock was set back to just before the last reload', () => {
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, `1:${NOW}`);
    expect(canReloadForModuleLoadError(CHUNK_ERROR, NOW - 1000)).toBe(false);
  });

  it('reloads when the mark lies far ahead of the clock, so a wrong clock cannot block it', () => {
    // the distance counts in both directions: a mark two guard times in the future is as old as one in the past
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, `1:${NOW + 2 * MODULE_RELOAD_GUARD_MS}`);
    expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(true);
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it.each(['', 'soon', '1', '1:', ':5', '-1:5', '1:-5', '1.5:5', 'NaN:NaN', '1:5:6', ' 1:5', '9999:5'])(
    'treats the mark %j, which it cannot understand, as a reason not to reload',
    (stored) => {
      window.sessionStorage.setItem(MODULE_RELOAD_KEY, stored);
      expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
      expect(reload).not.toHaveBeenCalled();
    }
  );

  it('does not reload when the browser says it is offline', () => {
    vi.spyOn(window.navigator, 'onLine', 'get').mockReturnValue(false);
    expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(MODULE_RELOAD_KEY)).toBeNull();
  });

  it('does not reload when sessionStorage cannot be read: nothing would stop a loop', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new DOMException('The operation is insecure.', 'SecurityError');
    });
    expect(canReloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
    expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload when the mark cannot be written (storage full)', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('The quota has been exceeded.', 'QuotaExceededError');
    });
    expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload when the browser drops the write without an error, on any of 20 loads', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {});
    for (let load = 0; load < 20; load += 1) {
      expect(reloadForModuleLoadError(CHUNK_ERROR, NOW + load * 2 * MODULE_RELOAD_GUARD_MS)).toBe(false);
    }
    expect(reload).not.toHaveBeenCalled();
  });

  it('does not reload when the browser refuses any use of sessionStorage', () => {
    // Safari with all cookies blocked, or a sandboxed frame, throws already on reading the property
    const descriptor = Object.getOwnPropertyDescriptor(window, 'sessionStorage');
    Object.defineProperty(window, 'sessionStorage', {
      configurable: true,
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
    try {
      expect(reloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(false);
      expect(reload).not.toHaveBeenCalled();
    } finally {
      if (descriptor) {
        Object.defineProperty(window, 'sessionStorage', descriptor);
      }
    }
  });

  it('canReloadForModuleLoadError only reads', () => {
    expect(canReloadForModuleLoadError(CHUNK_ERROR, NOW)).toBe(true);
    expect(window.sessionStorage.getItem(MODULE_RELOAD_KEY)).toBeNull();
    expect(reload).not.toHaveBeenCalled();
  });
});
