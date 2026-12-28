/** Restores the saved look and color scheme before first paint (blocking non-module script). */
(() => {
  const root = document.documentElement;
  try {
    const { accessible, colors, flat, still, welcome, xp } = JSON.parse(localStorage.getItem("win2kcss") ?? "{}");
    root.classList.toggle("win2k-accessible", accessible === true);
    root.classList.toggle("win2k-xp", xp === true);
    root.classList.toggle("win2k-dark", colors?.["color-scheme"] === "dark" && colors["--sys-text"] === "#ffffff");
    if (welcome === false) root.classList.add("no-welcome");
    if (flat === true) root.style.setProperty("--win2k-title-fade", "0%");
    if (still === true) root.style.setProperty("--win2k-menu-slide", "0s");
    for (const [name, value] of Object.entries(colors ?? {})) {
      if (
        (/^--sys-[a-z-]+$/.test(name) && /^#[0-9a-f]{6}$/i.test(String(value))) ||
        (name === "color-scheme" && value === "dark") ||
        (name === "--win2k-disabled" && value === "grayscale(1) contrast(0.5) opacity(0.7)")
      ) {
        root.style.setProperty(name, String(value));
      }
    }
  } catch {
    // Storage blocked or invalid: keep defaults.
  }
})();
