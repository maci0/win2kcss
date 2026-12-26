/** Names of chosen files, for a file field and a drop area. */

/**
 * Runs a `.win2k-file` or `.win2k-drop`. Its `<input type="file">` does the work; this
 * writes the names of the files into the `.win2k-edit` or `<span>` beside it and
 * outlines a drop area while files are over it.
 */
export function fileField(root: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  const input = root.querySelector('input[type="file"]') as HTMLInputElement | null;
  const label = root.querySelector(".win2k-edit") ?? root.querySelector("span");
  if (!input || !label || signal?.aborted) return;
  const empty = label.textContent;
  let timer = 0;
  const show = () => {
    label.textContent = [...(input.files ?? [])].map((file) => file.name).join("; ") || empty;
  };
  show(); // A reload may keep the files.
  input.addEventListener("change", show, { signal });
  input.form?.addEventListener(
    "reset",
    () => {
      clearTimeout(timer);
      timer = window.setTimeout(show);
    },
    { signal },
  );
  signal?.addEventListener("abort", () => {
    clearTimeout(timer);
    root.classList.remove("win2k-over");
  });
  if (!root.matches(".win2k-drop")) return;
  for (const [name, over] of [
    ["dragenter", true],
    ["dragleave", false],
    ["drop", false],
  ] as const) {
    input.addEventListener(name, () => root.classList.toggle("win2k-over", over), { signal });
  }
}
