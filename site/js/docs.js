/** Runs the examples and adds the copy buttons. The pages work without it. */
import { enhance } from "win2kcss";
import { load, save } from "./settings.js";

enhance();

for (const pre of /** @type {NodeListOf<HTMLElement>} */ (document.querySelectorAll(".code > pre"))) {
  const bar = document.createElement("div");
  bar.className = "code-bar";
  const lang = document.createElement("span");
  lang.textContent = pre.parentElement?.dataset.language?.toUpperCase() ?? "";
  const button = document.createElement("button");
  button.type = "button";
  button.className = "win2k-button";
  button.textContent = "Copy";
  button.setAttribute("aria-live", "polite");
  let timer = 0;
  button.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(pre.textContent);
      button.textContent = "Copied";
    } catch {
      getSelection()?.selectAllChildren(pre);
      button.textContent = "Selected";
    }
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      button.textContent = "Copy";
    }, 2000);
  });
  bar.append(lang, button);
  pre.before(bar);
}

const root = document.documentElement;
const toggle = document.querySelector("#accessible");
if (toggle instanceof HTMLButtonElement) {
  toggle.hidden = false;
  toggle.setAttribute("aria-pressed", String(root.classList.contains("win2k-accessible")));
  toggle.addEventListener("click", () => {
    const on = root.classList.toggle("win2k-accessible");
    toggle.setAttribute("aria-pressed", String(on));
    save({ ...load(), accessible: on });
  });
}

// The topic scrolls, not the page, so Page Down has to reach it.
const topic = document.querySelector("#topic");
if (topic instanceof HTMLElement && !location.hash && matchMedia("(width >= 720px)").matches) {
  topic.focus({ preventScroll: true });
}
