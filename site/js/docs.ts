/** Runs examples, adds copy buttons, and prefetches/swaps docs pages without full reloads. */
import { enhance, tooltips } from "win2kcss";
import { load, save } from "./settings.js";

const root = document.documentElement;
const topic = document.querySelector("#topic");
const contents = document.querySelector("#contents");
const toolbar = document.querySelector(".help > .win2k-toolbar");

let pageAbort: AbortController | undefined;

/** Adds copy bars to code blocks inside `container`. */
function addCopyBars(container: ParentNode) {
  for (const pre of container.querySelectorAll(".code > pre") as NodeListOf<HTMLElement>) {
    if (pre.previousElementSibling?.classList.contains("code-bar")) continue;
    const bar = document.createElement("div");
    bar.className = "code-bar";
    const lang = document.createElement("span");
    lang.textContent = pre.parentElement?.dataset.language?.toUpperCase() ?? "";
    const button = document.createElement("button");
    button.type = "button";
    button.className = "win2k-button";
    button.textContent = "Copy";
    button.setAttribute("aria-live", "polite");
    bar.append(lang, button);
    pre.before(bar);
  }
}

function initArticle(container: ParentNode) {
  pageAbort?.abort();
  pageAbort = new AbortController();
  enhance(container, { signal: pageAbort.signal });
  addCopyBars(container);
  initIcons(container);
  // Keep volume example open; a closed button shows nothing.
  const flyout = container.querySelector(".demo .win2k-flyout");
  if (flyout instanceof HTMLElement) {
    flyout.hidden = false;
    container.querySelector(`[aria-controls="${flyout.id}"]`)?.setAttribute("aria-expanded", "true");
  }
}

// Single delegated listener for all Copy buttons.
const copyTimers: WeakMap<HTMLButtonElement, number> = new WeakMap();
topic?.addEventListener("click", async (event) => {
  const button = event.target instanceof Element ? event.target.closest(".code-bar > .win2k-button") : null;
  if (!(button instanceof HTMLButtonElement)) return;
  const pre = button.parentElement?.nextElementSibling;
  if (!(pre instanceof HTMLElement)) return;
  try {
    await navigator.clipboard.writeText(pre.textContent);
    button.textContent = "Copied";
  } catch {
    getSelection()?.selectAllChildren(pre);
    button.textContent = "Selected";
  }
  clearTimeout(copyTimers.get(button));
  copyTimers.set(
    button,
    window.setTimeout(() => {
      button.textContent = "Copy";
    }, 2000),
  );
});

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

// Enhance toolbar/tree once, then initialize the article with its own AbortController.
if (toolbar) enhance(toolbar);
if (topic) {
  tooltips(document.body);
  initArticle(topic);
} else enhance();

// Prefetch and swap internal doc pages.
const prefetched: Map<string, Promise<string | null>> = new Map();
const parser = new DOMParser();
let navId = 0;
let currentPath = location.pathname;

const isDocLink = (link: HTMLAnchorElement) =>
  link.origin === location.origin &&
  /\/docs\/[^/]+\/$/.test(link.pathname) &&
  !link.hasAttribute("download") &&
  link.target === "";

function prefetch(url: string) {
  const key = url.split("#")[0] ?? url;
  if (prefetched.has(key)) return prefetched.get(key);
  const req = fetch(key, { credentials: "same-origin" })
    .then((res) => (res.ok ? res.text() : null))
    .catch(() => null)
    .then((text) => {
      if (text === null) prefetched.delete(key);
      return text;
    });
  prefetched.set(key, req);
  return req;
}

function warm(event: Event) {
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (link instanceof HTMLAnchorElement && isDocLink(link)) prefetch(link.href);
}
document.addEventListener("pointerenter", warm, { capture: true, passive: true });
document.addEventListener("focusin", warm, { passive: true });

async function navigate(href: string, push: boolean) {
  if (!(topic instanceof HTMLElement)) return false;
  const id = ++navId;
  const html = await prefetch(href);
  if (id !== navId) return true;
  if (!html) return false;
  const doc = parser.parseFromString(html, "text/html");
  // Pages with interactive example scripts need native module execution.
  if (doc.querySelector("#topic script")) return false;
  const nextArticle = doc.querySelector("#topic > article");
  const nextPages = doc.querySelector("#topic > .pages");
  if (!nextArticle) return false;

  topic.querySelector("article")?.replaceWith(nextArticle);
  if (nextPages) topic.querySelector(".pages")?.replaceWith(nextPages);
  document.title = doc.title;

  if (toolbar) {
    for (const rel of ["prev", "next"]) {
      const nextBtn = doc.querySelector(`.help > .win2k-toolbar a[rel="${rel}"]`);
      const curBtn = toolbar.querySelector(`a[rel="${rel}"]`);
      if (curBtn && nextBtn) curBtn.replaceWith(nextBtn);
      else if (curBtn) curBtn.remove();
      else if (nextBtn) {
        const before =
          rel === "prev"
            ? (toolbar.querySelector('a[rel="next"]') ?? toolbar.querySelector('a[href="../../"]'))
            : toolbar.querySelector('a[href="../../"]');
        before?.before(nextBtn);
      }
    }
  }

  const target = new URL(href);
  if (contents) {
    contents.querySelector('[aria-current="page"]')?.removeAttribute("aria-current");
    for (const a of contents.querySelectorAll("a[href]")) {
      if (a instanceof HTMLAnchorElement && a.pathname === target.pathname) {
        a.setAttribute("aria-current", "page");
        break;
      }
    }
  }

  if (push) {
    if (location.hash === "#contents") location.hash = "";
    history.pushState(null, "", target.href);
  }
  currentPath = target.pathname;
  initArticle(topic);
  const hashEl = target.hash ? document.getElementById(target.hash.slice(1)) : null;
  if (hashEl) hashEl.scrollIntoView();
  else {
    topic.scrollTop = 0;
    window.scrollTo(0, 0);
  }
  return true;
}

document.addEventListener("click", (event) => {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
    return;
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(link instanceof HTMLAnchorElement) || !isDocLink(link)) return;
  if (link.pathname === location.pathname) return;
  event.preventDefault();
  navigate(link.href, true).then((ok) => {
    if (!ok) location.href = link.href;
  });
});

window.addEventListener("popstate", () => {
  if (location.pathname === currentPath) return;
  navigate(location.href, false).then((ok) => {
    if (!ok) location.reload();
  });
});

// Topic pane scrolls instead of window; forward Page Down to it.
if (topic instanceof HTMLElement && !location.hash && matchMedia("(width >= 720px)").matches) {
  topic.focus({ preventScroll: true });
}

function initIcons(container: ParentNode) {
  const tools = container.querySelector<HTMLElement>("#icon-tools");
  if (!tools) return;
  const search = tools.querySelector("input");
  const size = tools.querySelector("select");
  const count = tools.querySelector("output");
  if (!search || !size || !count) return;
  const groups = Array.from(container.querySelectorAll<HTMLElement>("article > .icons"), (list) => {
    const heading = list.previousElementSibling;
    if (!heading) throw new Error("Missing icon category");
    const group = document.createElement("section");
    heading.before(group);
    while (
      group.nextElementSibling &&
      (group.nextElementSibling === heading || group.nextElementSibling.tagName !== "H2")
    ) {
      group.append(group.nextElementSibling);
    }
    const items = Array.from(list.querySelectorAll("li"), (item) => {
      const icon = item.querySelector("img");
      const label = item.querySelector("code");
      if (!icon || !label) throw new Error("Missing icon or name");
      const name = item.textContent.trim();
      const link = document.createElement("a");
      link.href = icon.src;
      link.download = `${name}.svg`;
      link.title = `Download ${link.download}`;
      link.setAttribute("aria-label", link.title);
      const small = icon.cloneNode() as HTMLImageElement;
      small.width = small.height = 16;
      link.append(icon, small, label);
      item.append(link);
      return { item, text: `${heading.textContent} ${name}`.toLowerCase() };
    });
    return { group, items };
  });

  const update = () => {
    const terms = search.value.toLowerCase().trim().split(/\s+/);
    let matches = 0;
    for (const { group, items } of groups) {
      const before = matches;
      for (const { item, text } of items) {
        item.hidden = !terms.every((term) => text.includes(term));
        if (!item.hidden) matches++;
      }
      group.hidden = before === matches;
    }
    count.textContent = matches
      ? `${matches} ${matches === 1 ? "icon" : "icons"} · Click to download SVG`
      : "No matches. Try another name.";
    tools.dataset.size = size.value;
  };

  search.addEventListener("input", update);
  size.addEventListener("change", update);
  container.querySelector("article")?.addEventListener("keydown", (event) => {
    if (!(event.target instanceof HTMLAnchorElement) || !event.target.closest(".icons")) return;
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    const links = Array.from(container.querySelectorAll<HTMLAnchorElement>(".icons li:not([hidden]) a"));
    links[links.indexOf(event.target) + step]?.focus();
    event.preventDefault();
  });
  tools.hidden = false;
  update();
}
