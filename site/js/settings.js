/** Persists Display Properties settings in localStorage (also read by restore.js). */

const KEY = "win2kcss";

/** @typedef {{ accessible?: boolean, outline?: boolean, flat?: boolean, seeds?: import("./schemes.js").Seeds, colors?: Record<string, string>, welcome?: boolean, xp?: boolean }} Settings */

/** @returns {Settings} */
export function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    return {};
  }
}

/** @param {Settings} settings */
export function save(settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Private windows may block storage; settings remain in-session only.
  }
}
