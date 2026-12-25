/** Puts the visitor's color scheme back before the first paint. Not a module, so it blocks. */
(() => {
  const root = document.documentElement;
  try {
    const { accessible, colors } = JSON.parse(localStorage.getItem("win2kcss") ?? "{}");
    root.classList.toggle("win2k-accessible", accessible === true);
    for (const [name, value] of Object.entries(colors ?? {})) {
      if (/^--sys-[a-z-]+$/.test(name) && /^#[0-9a-f]{6}$/i.test(String(value))) {
        root.style.setProperty(name, String(value));
      }
    }
  } catch {
    // Storage is blocked or holds something else: the page keeps its defaults.
  }
})();
