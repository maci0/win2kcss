/** Persists Display Properties settings in localStorage (also read by restore.js). */

const KEY = "win2kcss";

/** @typedef {{ accessible?: boolean, outline?: boolean, flat?: boolean, still?: boolean, seeds?: import("./schemes.js").Seeds, colors?: Record<string, string>, welcome?: boolean, xp?: boolean }} Settings */

/** @type {Settings | undefined} */
let cache;
let pending = false;

/** @returns {Settings} */
export function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    cache = {};
  }
  return cache ?? {};
}

/** @param {Settings} settings */
export function save(settings) {
  cache = settings;
  if (pending) return;
  pending = true;
  queueMicrotask(() => {
    pending = false;
    try {
      localStorage.setItem(KEY, JSON.stringify(cache));
    } catch {
      // Private windows may block storage; settings remain in-session only.
    }
  });
}
