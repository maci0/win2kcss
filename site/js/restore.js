/** Restores saved color scheme before first paint (blocking non-module script). */
(() => {
  const root = document.documentElement;
  try {
    const { accessible, colors, flat, welcome } = JSON.parse(localStorage.getItem("win2kcss") ?? "{}");
    root.classList.toggle("win2k-accessible", accessible === true);
    if (welcome === false) root.classList.add("no-welcome");
    if (flat === true) root.style.setProperty("--win2k-title-fade", "0%");
    for (const [name, value] of Object.entries(colors ?? {})) {
      if (
        (/^--sys-[a-z-]+$/.test(name) && /^#[0-9a-f]{6}$/i.test(String(value))) ||
        (name === "color-scheme" && value === "dark")
      ) {
        root.style.setProperty(name, String(value));
      }
    }
  } catch {
    // Storage blocked or invalid: keep defaults.
  }
})();
