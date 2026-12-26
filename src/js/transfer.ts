/** Dual-list transfer control (Customize Toolbar / column chooser). */
import { closest, emit, idOf } from "./dom.js";

/**
 * Wires a `.win2k-transfer` container with two `.win2k-listbox` lists and action
 * buttons (`data-transfer="add" | "remove" | "add-all" | "remove-all" | "up" | "down"`).
 * Activating an item moves it to the other list. Updates button disabled states and
 * emits `win2k:change` with `{ action, items }`.
 */
export function transfer(root: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return;
  const lists = [...root.querySelectorAll('.win2k-listbox[role="listbox"]')] as HTMLElement[];
  const [source, target] = lists;
  if (!source || !target) return;

  const opts = (box: HTMLElement) =>
    ([...box.querySelectorAll('[role="option"]')] as HTMLElement[]).filter(
      (o) => !o.hidden && o.getAttribute("aria-disabled") !== "true",
    );
  const picked = (box: HTMLElement) => opts(box).filter((o) => o.getAttribute("aria-selected") === "true");
  const btn = (action: string) => root.querySelector(`[data-transfer="${action}"]`) as HTMLButtonElement | null;

  const sync = () => {
    const srcAll = opts(source);
    const dstAll = opts(target);
    const srcSel = picked(source);
    const dstSel = picked(target);
    const set = (name: string, disabled: boolean) => {
      const b = btn(name);
      if (b) b.disabled = disabled;
    };
    set("add", srcSel.length === 0);
    set("remove", dstSel.length === 0);
    set("add-all", srcAll.length === 0);
    set("remove-all", dstAll.length === 0);
    const single = dstSel.length === 1 ? dstSel[0] : null;
    const idx = single ? dstAll.indexOf(single) : -1;
    set("up", idx <= 0);
    set("down", idx < 0 || idx >= dstAll.length - 1);
  };

  const move = (from: HTMLElement, to: HTMLElement, moving: HTMLElement[], action: string) => {
    if (!moving.length) return;
    const allFrom = opts(from);
    const firstIdx = allFrom.indexOf(moving[0] ?? from);
    for (const other of opts(to)) other.setAttribute("aria-selected", "false");
    for (const item of moving) {
      item.setAttribute("aria-selected", "true");
      to.append(item);
    }
    const last = moving.at(-1);
    if (last) to.setAttribute("aria-activedescendant", idOf(last));
    const remain = opts(from);
    const next = remain[Math.min(firstIdx, remain.length - 1)];
    if (next) {
      next.setAttribute("aria-selected", "true");
      from.setAttribute("aria-activedescendant", idOf(next));
    } else from.removeAttribute("aria-activedescendant");
    sync();
    emit(root, "change", { action, items: moving });
  };

  const shift = (dir: -1 | 1) => {
    const sel = picked(target);
    if (sel.length !== 1) return;
    const item = sel[0];
    if (!item) return;
    const all = opts(target);
    const i = all.indexOf(item);
    const swap = all[i + dir];
    if (!swap) return;
    if (dir < 0) swap.before(item);
    else swap.after(item);
    item.scrollIntoView({ block: "nearest" });
    sync();
    emit(root, "change", { action: dir < 0 ? "up" : "down", items: [item] });
  };

  root.addEventListener(
    "click",
    (event) => {
      const button = closest(event, "[data-transfer]");
      if (!(button instanceof HTMLButtonElement) || button.disabled) return;
      const action = button.dataset.transfer;
      if (action === "add") move(source, target, picked(source), "add");
      else if (action === "remove") move(target, source, picked(target), "remove");
      else if (action === "add-all") move(source, target, opts(source), "add-all");
      else if (action === "remove-all") move(target, source, opts(target), "remove-all");
      else if (action === "up") shift(-1);
      else if (action === "down") shift(1);
    },
    { signal },
  );
  source.addEventListener(
    "win2k:activate",
    (event) => {
      const item = event.target;
      if (item instanceof HTMLElement && opts(source).includes(item)) move(source, target, [item], "add");
    },
    { signal },
  );
  target.addEventListener(
    "win2k:activate",
    (event) => {
      const item = event.target;
      if (item instanceof HTMLElement && opts(target).includes(item)) move(target, source, [item], "remove");
    },
    { signal },
  );
  for (const box of [source, target]) {
    box.addEventListener(
      "win2k:change",
      (event) => {
        event.stopPropagation();
        sync();
      },
      { signal },
    );
  }
  sync();
}
