/** Runs examples, adds copy buttons, and prefetches/swaps docs pages without full reloads. */
import { enhance } from "win2kcss";
import { load, save } from "./settings.js";

const root = document.documentElement;
const topic = document.querySelector("#topic");
const contents = document.querySelector("#contents");
const toolbar = document.querySelector(".help > .win2k-toolbar");

/** @type {AbortController | undefined} */
let pageAbort;

/** Adds copy bars to code blocks inside `container`. @param {ParentNode} container */
function addCopyBars(container) {
  for (const pre of /** @type {NodeListOf<HTMLElement>} */ (container.querySelectorAll(".code > pre"))) {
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

/** @param {ParentNode} container */
function initArticle(container) {
  pageAbort?.abort();
  pageAbort = new AbortController();
  enhance(container, { signal: pageAbort.signal });
  addCopyBars(container);
  // The volume example starts open: a lone button shows nothing of it.
  const flyout = container.querySelector(".demo .win2k-flyout");
  if (flyout instanceof HTMLElement) {
    flyout.hidden = false;
    container.querySelector(`[aria-controls="${flyout.id}"]`)?.setAttribute("aria-expanded", "true");
  }
}

// Single delegated listener for all Copy buttons.
/** @type {WeakMap<HTMLButtonElement, number>} */
const copyTimers = new WeakMap();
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
if (topic) initArticle(topic);
else enhance();

// Prefetch & swap internal doc pages so topic switches happen without a full reload.
/** @type {Map<string, Promise<string | null>>} */
const prefetched = new Map();
const parser = new DOMParser();

/** @param {HTMLAnchorElement} link */
const isDocLink = (link) =>
  link.origin === location.origin &&
  /\/docs\/[^/]+\/$/.test(link.pathname) &&
  !link.hasAttribute("download") &&
  link.target === "";

/** @param {string} url */
function prefetch(url) {
  const key = url.split("#")[0] ?? url;
  if (prefetched.has(key)) return prefetched.get(key);
  const req = fetch(key, { credentials: "same-origin" })
    .then((res) => (res.ok ? res.text() : null))
    .catch(() => null);
  prefetched.set(key, req);
  return req;
}

/** @param {Event} event */
function warm(event) {
  const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (link instanceof HTMLAnchorElement && isDocLink(link)) prefetch(link.href);
}
document.addEventListener("pointerenter", warm, { capture: true, passive: true });
document.addEventListener("focusin", warm, { passive: true });

/** @param {string} href @param {boolean} push */
async function navigate(href, push) {
  if (!(topic instanceof HTMLElement)) return false;
  const html = await prefetch(href);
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
      else if (nextBtn) toolbar.querySelector('a[href="../../"]')?.before(nextBtn);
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

  if (push) history.pushState(null, "", target.href);
  initArticle(topic);
  const hashEl = target.hash ? document.getElementById(target.hash.slice(1)) : null;
  if (hashEl) hashEl.scrollIntoView();
  else topic.scrollTop = 0;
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
  navigate(location.href, false).then((ok) => {
    if (!ok) location.reload();
  });
});

// The topic scrolls, not the page, so Page Down has to reach it.
if (topic instanceof HTMLElement && !location.hash && matchMedia("(width >= 720px)").matches) {
  topic.focus({ preventScroll: true });
}
