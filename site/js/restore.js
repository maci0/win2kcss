/** Restores saved color scheme before first paint (blocking non-module script). */
(() => {
  const root = document.documentElement;
  try {
    const { accessible, colors, welcome } = JSON.parse(localStorage.getItem("win2kcss") ?? "{}");
    root.classList.toggle("win2k-accessible", accessible === true);
    if (welcome === false) root.classList.add("no-welcome");
    for (const [name, value] of Object.entries(colors ?? {})) {
      if (/^--sys-[a-z-]+$/.test(name) && /^#[0-9a-f]{6}$/i.test(String(value))) {
        root.style.setProperty(name, String(value));
      }
    }
  } catch {
    // Storage blocked or invalid: keep defaults.
  }
})();
