/**
 * Menu bars, menu buttons, and context menus with Windows keyboard behavior.
 *
 * A trigger has `aria-haspopup` followed by its `.win2k-menu`:
 *
 *     <li role="none">
 *       <button class="win2k-menubar-item" role="menuitem" aria-haspopup="menu" aria-expanded="false">File</button>
 *       <ul class="win2k-menu" role="menu">...</ul>
 *     </li>
 *
 * Choosing an item closes the menu, restores focus, toggles its check mark,
 * clicks the item (so plain click listeners work), and emits bubbling `win2k:select`.
 */

/** Focus target on menu close: none, menu title, or prior focus. */
export type Refocus = "stay" | "title" | "back";
export type Options = { signal?: AbortSignal };

export interface MenuEntry {
  /** `&` marks the access key, `&&` is an ampersand, and text after a tab is the shortcut. */
  label: string;
  /** Runs when the item is chosen. */
  action?: () => void;
  /** Present on items with a check mark. */
  checked?: boolean;
  /** The mark is a dot, and the items around it lose theirs. */
  radio?: boolean;
  /** URL of a 16 pixel image. */
  icon?: string;
  /** Makes the item a link. */
  href?: string;
  /** Bold: what a double click would do. */
  default?: boolean;
  disabled?: boolean;
  /** Hidden behind the personalized-menu chevron until expanded. */
  rare?: boolean;
  /** A submenu. */
  items?: MenuList;
}
export type MenuList = (MenuEntry | "-")[];

import { closest, el, emit } from "./dom.js";

const TRIGGER = "[aria-haspopup]";

const menuOf = (trigger: Element) =>
  (trigger.nextElementSibling?.matches(".win2k-menu")
    ? trigger.nextElementSibling
    : trigger.querySelector(":scope > .win2k-menu")) as HTMLElement | null;

const triggerOf = (menu: Element) =>
  (menu.previousElementSibling?.matches(TRIGGER)
    ? menu.previousElementSibling
    : (menu.parentElement?.closest(`${TRIGGER}:not(.win2k-menu)`) ?? null)) as HTMLElement | null;

const itemsOf = (menu: Element) => {
  const expanded = menu.getAttribute("data-expanded") === "true";
  return ([...menu.querySelectorAll(".win2k-menu-item")] as HTMLElement[]).filter((item) => {
    if (item.closest(".win2k-menu") !== menu || item.hidden || item.matches(":disabled")) return false;
    if (!expanded && item.hasAttribute("data-rare")) return false;
    if (expanded && item.classList.contains("win2k-menu-more")) return false;
    return true;
  });
};

const isOpen = (el: Element) => el.getAttribute("aria-expanded") === "true";
const isDisabled = (el: Element) => el.matches(':disabled, [aria-disabled="true"]');

/** Moves a menu back inside the viewport. */
function fit(menu: HTMLElement) {
  menu.style.translate = "";
  menu.classList.remove("win2k-flip");
  const nested = menu.parentElement?.closest(".win2k-menu") !== null;
  let box = menu.getBoundingClientRect();
  const { clientWidth, clientHeight } = document.documentElement;
  if (nested && box.right > clientWidth) {
    menu.classList.add("win2k-flip");
    if (menu.getBoundingClientRect().left < 0) menu.classList.remove("win2k-flip");
    box = menu.getBoundingClientRect();
  }
  const dx = Math.min(0, clientWidth - box.right) || Math.max(0, -box.left);
  const dy = Math.min(0, clientHeight - box.bottom) || Math.max(0, -box.top);
  if (dx || dy) menu.style.translate = `${Math.max(dx, -box.left)}px ${Math.max(dy, -box.top)}px`;
}

let sliding: Animation | undefined;

/** Slides submenu out from its parent edge over `--win2k-menu-slide`. */
function slide(menu: HTMLElement) {
  const duration = Number.parseFloat(getComputedStyle(menu).animationDuration) * 1000;
  if (!duration) return;
  const flip = menu.classList.contains("win2k-flip");
  // The negative insets leave room for a shadow.
  sliding = menu.animate(
    [
      {
        transform: `translateX(${flip ? "" : "-"}100%)`,
        clipPath: flip ? "inset(0 100% -9px 0)" : "inset(0 -9px -9px 100%)",
      },
      { transform: "none", clipPath: "inset(0 -9px -9px 0)" },
    ],
    duration,
  );
}

function collapseInside(container: Element | null | undefined, self: boolean = true) {
  if (self && container instanceof HTMLElement) delete container.dataset.expanded;
  for (const menu of container?.querySelectorAll(".win2k-menu[data-expanded]") ?? []) {
    if (menu instanceof HTMLElement) delete menu.dataset.expanded;
  }
  for (const inner of container?.querySelectorAll('[aria-expanded="true"]') ?? []) {
    inner.setAttribute("aria-expanded", "false");
  }
}

/** Reveals rarely used items hidden behind `.win2k-menu-more`. */
function revealRare(menu: HTMLElement, focusRare: boolean = false) {
  if (menu.dataset.expanded === "true") return;
  const firstRare = ([...menu.querySelectorAll("[data-rare]")] as HTMLElement[]).find(
    (item) => item.closest(".win2k-menu") === menu && !item.hidden && !item.matches(":disabled"),
  );
  menu.dataset.expanded = "true";
  fit(menu);
  if (focusRare && firstRare) firstRare.focus();
}

function collapse(trigger: HTMLElement) {
  collapseInside(menuOf(trigger));
  trigger.setAttribute("aria-expanded", "false");
}

/** Focuses an item and closes the submenus beside it. */
function focusItem(item: HTMLElement | undefined) {
  collapseInside(item?.closest(".win2k-menu"), false);
  item?.focus();
}

function expand(trigger: HTMLElement, focus: "first" | "last" | "none" = "none") {
  const menu = menuOf(trigger);
  if (!menu || isDisabled(trigger)) return;
  sliding?.finish(); // fit() measures where menus end up.
  const opens = !isOpen(trigger);
  const level = trigger.closest(".win2k-menu, .win2k-menubar");
  for (const other of level?.querySelectorAll('[aria-expanded="true"]') ?? []) {
    if (other !== trigger && other instanceof HTMLElement) collapse(other);
  }
  trigger.setAttribute("aria-expanded", "true");
  fit(menu);
  if (opens && level?.matches(".win2k-menu")) slide(menu);
  const items = itemsOf(menu);
  if (focus !== "none") items.at(focus === "first" ? 0 : -1)?.focus();
}

/** The access key of an item: its underlined letter, or its first. */
const accessKey = (item: Element) =>
  (item.querySelector("u")?.textContent ?? item.textContent?.trim().charAt(0) ?? "").toLowerCase();

function check(item: HTMLElement) {
  const role = item.getAttribute("role");
  if (role === "menuitemcheckbox") {
    item.setAttribute("aria-checked", String(item.getAttribute("aria-checked") !== "true"));
  } else if (role === "menuitemradio") {
    const group = item.closest('[role="group"], .win2k-menu');
    for (const other of group?.querySelectorAll('[role="menuitemradio"]') ?? []) {
      if (other.closest('[role="group"], .win2k-menu') === group) {
        other.setAttribute("aria-checked", String(other === item));
      }
    }
  }
}

/** Keys, pointer and dismissal for the menus below `root`. */
function behave(
  root: HTMLElement,
  {
    signal,
    button,
    open,
    close,
    onEdge,
  }: {
    signal?: AbortSignal /** The button outside `root` that opens it. */;
    button?: HTMLElement /** Whether any menu is open. */;
    open: () => boolean /** Closes everything. */;
    close: (refocus: Refocus) => void /** Left or Right pressed past the outermost menu. */;
    onEdge?: (event: KeyboardEvent, trigger: HTMLElement) => void;
  },
) {
  let timer = 0;
  let x = 0;
  /** Runs after hover delay unless pointer moves diagonally toward the open submenu. */
  const later = (menu: Element, run: () => void) => {
    clearTimeout(timer);
    const from = x;
    timer = window.setTimeout(
      () => {
        const next = menu.querySelector('[aria-expanded="true"] + .win2k-menu');
        if (next?.matches(":hover")) return;
        const nearer = next?.classList.contains("win2k-flip") ? from - x : x - from;
        if (next && nearer > 3) later(menu, run);
        else run();
      },
      Number.parseFloat(getComputedStyle(menu).animationDelay) * 1000,
    );
  };
  root.addEventListener(
    "pointermove",
    (event) => {
      x = event.clientX;
    },
    { signal },
  );

  root.addEventListener(
    "keydown",
    (event) => {
      const item = closest(event, ".win2k-menu-item");
      const menu = item?.closest(".win2k-menu");
      if (!(item instanceof HTMLElement) || !menu || event.ctrlKey || event.metaKey) return;
      const items = itemsOf(menu);
      const at = items.indexOf(item);
      const parent = triggerOf(menu);
      const nested = parent?.closest(".win2k-menu") != null;
      const { key } = event;
      clearTimeout(timer); // the keyboard overrules a resting pointer

      if (key === "ArrowDown") focusItem(items[(at + 1) % items.length]);
      else if (key === "ArrowUp") focusItem(items.at(at - 1));
      else if (key === "Home") focusItem(items[0]);
      else if (key === "End") focusItem(items.at(-1));
      else if (key === "ArrowRight" && item.matches(TRIGGER)) expand(item, "first");
      else if ((key === "ArrowLeft" || key === "Escape") && nested && parent) {
        collapse(parent);
        parent.focus();
      } else if (key === "ArrowRight" || key === "ArrowLeft") {
        if (parent) onEdge?.(event, parent);
      } else if (key === "Escape") close("title");
      else if (key === "Tab") {
        close("title");
        return;
      } else if ((key === "Enter" || key === " ") && item.matches(TRIGGER)) expand(item, "first");
      else if (key.length === 1 && key !== " ") {
        const after = [...items.slice(at + 1), ...items.slice(0, at + 1)];
        const hits = after.filter((other) => accessKey(other) === key.toLowerCase());
        focusItem(hits[0]);
        if (hits.length === 1) hits[0]?.click();
      } else return;
      event.preventDefault();
      event.stopPropagation();
    },
    { signal },
  );

  // Capture phase closes menu and restores focus before item listeners run (may focus another window).
  root.addEventListener(
    "click",
    (event) => {
      const item = closest(event, ".win2k-menu-item");
      if (!(item instanceof HTMLElement)) return;
      if (isDisabled(item)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      } else if (item.classList.contains("win2k-menu-more")) {
        event.preventDefault();
        event.stopImmediatePropagation();
        const menu = item.closest(".win2k-menu");
        if (menu instanceof HTMLElement) revealRare(menu, true);
      } else if (item.matches(TRIGGER)) {
        expand(item, event.detail === 0 ? "first" : "none");
      } else {
        close("back");
        check(item);
      }
    },
    { signal, capture: true },
  );
  root.addEventListener(
    "click",
    (event) => {
      const item = closest(event, ".win2k-menu-item");
      if (item && !item.matches(TRIGGER)) emit(item, "select");
    },
    { signal },
  );

  root.addEventListener(
    "pointerover",
    (event) => {
      const item = closest(event, ".win2k-menu-item");
      if (!(item instanceof HTMLElement) || event.pointerType === "touch" || item === document.activeElement) return;
      item.focus({ preventScroll: true });
      x = event.clientX;
      const menu = item.closest(".win2k-menu") ?? root;
      later(menu, () => {
        if (!open()) return;
        if (item.classList.contains("win2k-menu-more") && menu instanceof HTMLElement) revealRare(menu);
        else if (item.matches(TRIGGER)) expand(item);
        else collapseInside(menu, false);
      });
    },
    { signal },
  );

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (!open() || !(event.target instanceof Node)) return;
      if (!root.contains(event.target) && !button?.contains(event.target)) close("stay");
    },
    { signal, capture: true },
  );
  window.addEventListener("blur", () => open() && close("stay"), { signal });
  signal?.addEventListener("abort", () => {
    clearTimeout(timer);
    if (open()) close("stay");
  });
}

/** Remembers what had focus before it entered `root`, to go back there. */
function focusMemory(root: HTMLElement, signal?: AbortSignal) {
  let last: EventTarget | null = null;
  root.addEventListener(
    "focusin",
    ({ relatedTarget }) => {
      if (!(relatedTarget instanceof Node && root.contains(relatedTarget))) last = relatedTarget;
    },
    { signal },
  );
  return () => {
    if (last instanceof HTMLElement && last.isConnected) last.focus({ preventScroll: true });
    else if (document.activeElement instanceof HTMLElement && root.contains(document.activeElement)) {
      document.activeElement.blur();
    }
  };
}

function prepare(menu: Element) {
  for (const item of menu.querySelectorAll(".win2k-menu-item")) (item as HTMLElement).tabIndex = -1;
  for (const trigger of menu.querySelectorAll(TRIGGER)) {
    if (!trigger.hasAttribute("aria-expanded")) trigger.setAttribute("aria-expanded", "false");
  }
}

/** Runs a `.win2k-menubar`. */
export function menubar(bar: HTMLElement, { signal }: Options = {}) {
  if (signal?.aborted) return;
  const titles = () =>
    ([...bar.querySelectorAll(".win2k-menubar-item")] as HTMLElement[]).filter(
      (title) => !title.hidden && !title.matches(":disabled"),
    );
  const back = focusMemory(bar, signal);
  const open = () => titles().some(isOpen);
  const close = (refocus: Refocus) => {
    const current = titles().find(isOpen);
    for (const title of titles()) if (title.matches(TRIGGER)) collapse(title);
    if (refocus === "title") current?.focus();
    else if (refocus === "back") back();
  };

  const go = (title: HTMLElement | undefined, show: boolean, focus: "first" | "last" | "none" = "first") => {
    if (!title) return;
    for (const other of titles()) other.tabIndex = other === title ? 0 : -1;
    title.focus();
    if (show) expand(title, focus);
  };
  const beside = (from: HTMLElement, step: number) => {
    const all = titles();
    return all.at((all.indexOf(from) + step) % all.length);
  };

  prepare(bar);
  titles().forEach((title, i) => {
    title.tabIndex = i === 0 ? 0 : -1;
  });

  bar.addEventListener(
    "pointerdown",
    (event) => {
      const title = closest(event, ".win2k-menubar-item");
      if (!(title instanceof HTMLElement) || event.button !== 0) return;
      event.preventDefault(); // go() moves focus, once.
      if (isOpen(title)) close("back");
      else go(title, true, "none");
    },
    { signal },
  );
  bar.addEventListener(
    "pointerover",
    (event) => {
      const title = closest(event, ".win2k-menubar-item");
      if (title instanceof HTMLElement && open() && !isOpen(title)) go(title, true, "none");
    },
    { signal },
  );
  bar.addEventListener(
    "click",
    (event) => {
      // Non-pointer clicks come from Enter, Space, or assistive tech.
      const title = closest(event, ".win2k-menubar-item");
      if (title instanceof HTMLElement && event.detail === 0 && title.matches(TRIGGER)) go(title, true);
    },
    { signal },
  );
  bar.addEventListener(
    "keydown",
    (event) => {
      const title = closest(event, ".win2k-menubar-item");
      if (!(title instanceof HTMLElement) || event.ctrlKey || event.metaKey) return;
      const { key } = event;
      if (key === "ArrowRight") go(beside(title, 1), open());
      else if (key === "ArrowLeft") go(beside(title, -1), open());
      else if (key === "ArrowDown") go(title, true);
      else if (key === "ArrowUp") go(title, true, "last");
      else if (key === "Home") go(titles()[0], open());
      else if (key === "End") go(titles().at(-1), open());
      else if (key === "Escape") {
        if (open()) close("title");
        else back();
      } else if (key === "Tab") {
        if (open()) close("stay");
        return;
      } else if (key.length === 1 && key !== " " && !event.altKey) {
        go(
          titles().find((other) => accessKey(other) === key.toLowerCase()),
          true,
        );
      } else return;
      event.preventDefault();
      event.stopPropagation();
    },
    { signal },
  );

  behave(bar, {
    signal,
    open,
    close,
    onEdge: (event, title) => go(beside(title, event.key === "ArrowRight" ? 1 : -1), true),
  });
}

/** Runs a button with a menu after it, such as Start. */
export function menuButton(button: HTMLElement, { signal }: Options = {}) {
  const menu = menuOf(button);
  if (!menu || signal?.aborted) return;
  prepare(menu);
  button.setAttribute("aria-expanded", "false");
  const close = (refocus: Refocus) => {
    collapse(button);
    if (refocus !== "stay") button.focus();
  };
  button.addEventListener(
    "click",
    (event) => {
      if (isOpen(button)) close("title");
      else expand(button, event.detail === 0 ? "first" : "none");
    },
    { signal },
  );
  button.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "ArrowDown" || event.key === "ArrowUp")
        expand(button, event.key === "ArrowDown" ? "first" : "last");
      else if (event.key === "Escape" && isOpen(button)) close("title");
      else if (event.key === "Tab") {
        if (isOpen(button)) close("stay");
        return;
      } else return;
      event.preventDefault();
      event.stopPropagation();
    },
    { signal },
  );
  behave(menu, { signal, button, open: () => isOpen(button), close });
}

/**
 * Opens `menu` at the pointer on right-click or long-press, or at the focused
 * element on Menu key / Shift+F10. Reparents the menu to the end of `body` or
 * the target's enclosing dialog.
 */
export function contextMenu(targets: HTMLElement | HTMLElement[], menu: HTMLElement, { signal }: Options = {}) {
  if (signal?.aborted) return;
  const all = [targets].flat();
  const back = focusMemory(menu, signal);
  const close = (refocus: Refocus) => {
    menu.hidden = true;
    collapseInside(menu);
    if (refocus !== "stay") back();
  };
  prepare(menu);
  menu.hidden = true;
  menu.style.position = "fixed";
  (all[0]?.closest("dialog") ?? document.body).append(menu);
  for (const target of all) {
    target.addEventListener(
      "contextmenu",
      (event) => {
        event.preventDefault();
        event.stopPropagation(); // The innermost target wins.
        collapseInside(menu);
        let { clientX: x, clientY: y } = event;
        if (event.button !== 2 && !(event.button === 0 && event.ctrlKey) && event.pointerType !== "touch") {
          const from =
            document.activeElement && target.contains(document.activeElement) ? document.activeElement : target;
          const box = from.getBoundingClientRect();
          x = box.left + 8;
          y = box.top + 8;
        }
        menu.style.left = `${x}px`;
        menu.style.top = `${y}px`;
        menu.hidden = false;
        // Opens upward when space below the pointer is insufficient.
        if (y + menu.offsetHeight > window.innerHeight) menu.style.top = `${Math.max(0, y - menu.offsetHeight)}px`;
        fit(menu);
        itemsOf(menu)[0]?.focus({ preventScroll: true });
      },
      { signal },
    );
  }
  menu.addEventListener("contextmenu", (event) => event.preventDefault(), { signal });
  behave(menu, { signal, open: () => !menu.hidden, close });
}

/** Turns `"&New\tCtrl+N"` into an underlined access key and a shortcut. */
export function menuLabel(label: string) {
  const [text = "", shortcut] = label.split("\t");
  const out = document.createDocumentFragment();
  const [, before = "", key, after = ""] = /^((?:[^&]|&&)*)&([^&])(.*)$/su.exec(text) ?? [undefined, text];
  const plain = (part: string) => part.replaceAll("&&", "&");
  out.append(el("span", {}, plain(before), key ? el("u", { text: key }) : false, key ? plain(after) : false));
  if (shortcut) out.append(el("span", { class: "win2k-menu-shortcut", text: shortcut }));
  return out;
}

/** Builds a `.win2k-menu` from data. */
export function createMenu(entries: MenuList): HTMLUListElement {
  const hasRare = entries.some((entry) => entry !== "-" && entry.rare);
  return el(
    "ul",
    { class: "win2k-menu", role: "menu" },
    ...entries.map((entry) => {
      if (entry === "-") return el("li", { class: "win2k-separator", role: "separator" });
      const role = entry.checked === undefined ? "menuitem" : entry.radio ? "menuitemradio" : "menuitemcheckbox";
      const item = el(
        entry.href ? "a" : "button",
        {
          href: entry.href,
          type: entry.href ? undefined : "button",
          class: entry.default ? "win2k-menu-item win2k-default" : "win2k-menu-item",
          role,
          "aria-checked": entry.checked === undefined ? undefined : String(entry.checked),
          "aria-disabled": entry.disabled ? "true" : undefined,
          "aria-haspopup": entry.items ? "menu" : undefined,
          "aria-expanded": entry.items ? "false" : undefined,
          "data-rare": entry.rare ? "" : undefined,
        },
        entry.icon ? el("img", { src: entry.icon, alt: "" }) : false,
        menuLabel(entry.label),
      );
      if (entry.action) item.addEventListener("win2k:select", entry.action);
      const sub = entry.items ? createMenu(entry.items) : false;
      if (sub) sub.setAttribute("aria-label", item.textContent ?? "");
      return el("li", { role: "none" }, item, sub);
    }),
    hasRare
      ? el(
          "li",
          { role: "none" },
          el("button", {
            type: "button",
            class: "win2k-menu-item win2k-menu-more",
            role: "menuitem",
            "aria-label": "Show more items",
          }),
        )
      : false,
  );
}
