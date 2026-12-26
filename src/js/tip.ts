/** Tip of the Day controller. */
import { closest, emit } from "./dom.js";

/**
 * Cycles through `tips` inside a `.win2k-tip` dialog or panel. Wires buttons with
 * `data-tip="next"` and `data-tip="prev"`, updates `.win2k-tip-text > p` (and
 * `.win2k-tip-heading` when a tip is an object with `heading`), and emits bubbling
 * `win2k:change` with `{ index, tip }`.
 * @returns Controls for stepping through tips.
 */
export function tipOfTheDay(
  root: HTMLElement,
  tips: readonly (string | { heading?: string; text: string })[],
  { index = 0, signal }: { index?: number; signal?: AbortSignal } = {},
): { next: () => void; prev: () => void; show: (index: number) => void; index: () => number } {
  const body = root.querySelector(".win2k-tip-text > p");
  const heading = root.querySelector(".win2k-tip-heading");
  const defaultHeading = heading?.textContent ?? "";
  let current = tips.length ? ((index % tips.length) + tips.length) % tips.length : 0;
  if (signal?.aborted) return { next: () => {}, prev: () => {}, show: () => {}, index: () => current };

  const show = (i: number, fire: boolean = true) => {
    if (!tips.length) return;
    current = ((i % tips.length) + tips.length) % tips.length;
    const tip = tips[current];
    if (tip === undefined) return;
    if (typeof tip === "string") {
      if (heading) heading.textContent = defaultHeading;
      if (body) body.textContent = tip;
    } else {
      if (heading) heading.textContent = tip.heading ?? defaultHeading;
      if (body) body.textContent = tip.text;
    }
    if (fire) emit(root, "change", { index: current, tip });
  };

  const next = () => show(current + 1);
  const prev = () => show(current - 1);

  root.addEventListener(
    "click",
    (event) => {
      const button = closest(event, "[data-tip]");
      if (!(button instanceof HTMLButtonElement)) return;
      if (button.dataset.tip === "next") next();
      else if (button.dataset.tip === "prev") prev();
    },
    { signal },
  );

  show(current, false);
  return { next, prev, show: (i) => show(i, true), index: () => current };
}
