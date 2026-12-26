/** Persists Display Properties settings in localStorage (also read by restore.js). */

const KEY = "win2kcss";

export type Settings = {
  accessible?: boolean;
  outline?: boolean;
  flat?: boolean;
  still?: boolean;
  seeds?: import("./schemes.js").Seeds;
  colors?: Record<string, string>;
  welcome?: boolean;
  xp?: boolean;
};

let cache: Settings | undefined;
let pending = false;

export function load(): Settings {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {};
  } catch {
    cache = {};
  }
  return cache ?? {};
}

export function save(settings: Settings) {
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
