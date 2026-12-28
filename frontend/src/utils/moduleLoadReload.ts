import { isModuleLoadError } from './moduleLoadError';

/** sessionStorage key: `<count>:<time in ms>` of the automatic reloads after a failed code-file load */
export const MODULE_RELOAD_KEY = 'lanbilder-module-reload';

/** No second automatic reload this soon after the last one */
export const MODULE_RELOAD_GUARD_MS = 60_000;

/** At most this many automatic reloads in one tab: a file that fails on every load must end on the error page */
export const MODULE_RELOAD_MAX = 3;

/** When the page is still there this long after `location.reload()`, the reload did not happen */
export const MODULE_RELOAD_STALLED_MS = 10_000;

interface ReloadMark {
  count: number;
  at: number;
}

const MARK_PATTERN = /^(\d{1,3}):(\d{1,16})$/;

/** The stored mark; `null` when there is none; `undefined` when it cannot be read or understood */
function readMark(): ReloadMark | null | undefined {
  try {
    const stored = window.sessionStorage.getItem(MODULE_RELOAD_KEY);
    if (stored === null) {
      return null;
    }
    const match = MARK_PATTERN.exec(stored);
    return match ? { count: Number(match[1]), at: Number(match[2]) } : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Whether a failed code-file load (`isModuleLoadError`) may be answered with an automatic page
 * reload. No when: the browser says it is offline (the reload would replace the app's error page
 * with the browser's own); the tab has already reloaded `MODULE_RELOAD_MAX` times; the last reload
 * is less than `MODULE_RELOAD_GUARD_MS` away (in either direction, so a clock that was set back
 * opens nothing); or the mark cannot be read or understood, because without it nothing would stop a
 * reload loop. Reads only.
 */
export function canReloadForModuleLoadError(error: Error, now: number = Date.now()): boolean {
  if (!isModuleLoadError(error) || window.navigator.onLine === false) {
    return false;
  }
  const mark = readMark();
  if (mark === null) {
    return true;
  }
  return (
    mark !== undefined &&
    mark.count < MODULE_RELOAD_MAX &&
    Math.abs(now - mark.at) >= MODULE_RELOAD_GUARD_MS
  );
}

/**
 * Reload the page after a failed code-file load, when `canReloadForModuleLoadError` allows it.
 * Writes the new mark first and reloads only when the mark reads back as written: a browser that
 * drops the write without an error would otherwise reload without end. Returns whether a reload was
 * started.
 */
export function reloadForModuleLoadError(error: Error, now: number = Date.now()): boolean {
  if (!canReloadForModuleLoadError(error, now)) {
    return false;
  }
  const before = readMark();
  const mark = `${(before?.count ?? 0) + 1}:${Math.trunc(now)}`;
  try {
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, mark);
    if (window.sessionStorage.getItem(MODULE_RELOAD_KEY) !== mark) {
      return false;
    }
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
