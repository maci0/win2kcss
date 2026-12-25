/** What the visitor chose in Display Properties, kept in this browser. restore.js reads it too. */

const KEY = "win2kcss";

/** @typedef {{ accessible?: boolean, outline?: boolean, seeds?: import("./schemes.js").Seeds, colors?: Record<string, string>, welcome?: boolean }} Settings */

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
    // Private windows may refuse. The choice then lasts until the page closes.
  }
}
