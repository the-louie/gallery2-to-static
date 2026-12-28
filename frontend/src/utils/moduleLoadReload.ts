import { isModuleLoadError } from './moduleLoadError';

/** sessionStorage key: the time (ms) of the last automatic reload after a failed code-file load */
export const MODULE_RELOAD_KEY = 'lanbilder-module-reload-at';

/** No second automatic reload this soon after the first: a file that keeps failing must not loop */
export const MODULE_RELOAD_GUARD_MS = 60_000;

/**
 * Whether a failed code-file load (`isModuleLoadError`) may be answered with one automatic page
 * reload. No when a reload was made less than `MODULE_RELOAD_GUARD_MS` ago (in either direction, so
 * a clock that was set back does not open a loop), and no when sessionStorage cannot be read: without
 * the mark nothing would stop a reload loop. Reads only.
 */
export function canReloadForModuleLoadError(error: Error, now: number = Date.now()): boolean {
  if (!isModuleLoadError(error)) {
    return false;
  }
  try {
    const stored = window.sessionStorage.getItem(MODULE_RELOAD_KEY);
    if (stored === null) {
      return true;
    }
    const last = Number(stored);
    // an unreadable mark counts as "just reloaded"
    return Number.isFinite(last) && Math.abs(now - last) >= MODULE_RELOAD_GUARD_MS;
  } catch {
    return false;
  }
}

/**
 * Reload the page once after a failed code-file load. Writes the mark first and reloads only when
 * the mark was written. Returns whether a reload was started.
 */
export function reloadForModuleLoadError(error: Error, now: number = Date.now()): boolean {
  if (!canReloadForModuleLoadError(error, now)) {
    return false;
  }
  try {
    window.sessionStorage.setItem(MODULE_RELOAD_KEY, String(now));
  } catch {
    return false;
  }
  window.location.reload();
  return true;
}
