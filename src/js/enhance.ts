/** One call that finds the markup below an element and gives it its behavior. */
import { arrange } from "./arrange.js";
import { calendar, dateField } from "./calendar.js";
import { analogClock, timeZoneMap } from "./clock.js";
import { combo } from "./combo.js";
import { enhanceCore } from "./enhance-core.js";
import { expandList } from "./expandlist.js";
import { fileField } from "./file.js";
import { ipAddress } from "./ip.js";
import { mediaBar } from "./media.js";
import { overflow } from "./overflow.js";
import { permissions } from "./permissions.js";
import { reorderBands, reorderColumns } from "./reorder.js";
import { transfer } from "./transfer.js";
import { volume } from "./volume.js";
import { whatsThis } from "./whatsthis.js";

const wired: WeakMap<Element, Set<string>> = new WeakMap();

const claim = (el: Element, key: string, signal?: AbortSignal) => {
  let set = wired.get(el);
  if (set?.has(key)) return false;
  if (!set) {
    set = new Set();
    wired.set(el, set);
  }
  set.add(key);
  signal?.addEventListener("abort", () => wired.get(el)?.delete(key));
  return true;
};

/**
 * Initializes all matching components under `root` by class and role. Re-run on
 * dynamically added containers.
 */
export function enhance(root: ParentNode = document, options: { signal?: AbortSignal } = {}) {
  if (options.signal?.aborted) return;
  enhanceCore(root, options);
  const each = (selector: string, key: string, run: (el: HTMLElement) => unknown) => {
    const list: HTMLElement[] = [];
    if (root instanceof HTMLElement && root.matches(selector)) list.push(root);
    for (const el of root.querySelectorAll<HTMLElement>(selector)) list.push(el);
    for (const el of list) if (claim(el, key, options.signal)) run(el);
  };
  each(".win2k-desktop > .win2k-icons", "arrange", (el) => arrange(el, options));
  each(".win2k-volume[id]", "volume", (el) => {
    const button = document.querySelector(`[aria-controls="${CSS.escape(el.id)}"]`);
    if (button instanceof HTMLElement) volume(button, el, options);
  });
  each(".win2k-calendar:empty", "calendar", (el) => calendar(el, options));
  each(".win2k-datefield", "dateField", (el) => dateField(el, options));
  each("input.win2k-combo[list]", "combo", (el) => combo(el as HTMLInputElement, options));
  each(".win2k-ip", "ipAddress", (el) => ipAddress(el, options));
  each(".win2k-file, .win2k-drop", "fileField", (el) => fileField(el, options));
  each(".win2k-overflow", "overflow", (el) => overflow(el, options));
  each(".win2k-rebar", "reorderBands", (el) => reorderBands(el, options));
  each(".win2k-table[data-reorder]", "reorderColumns", (el) => reorderColumns(el as HTMLTableElement, options));
  each(".win2k-perms", "permissions", (el) => permissions(el, options));
  each(".win2k-transfer", "transfer", (el) => transfer(el, options));
  each(".win2k-expandlist", "expandList", (el) => expandList(el, options));
  each(".win2k-media", "mediaBar", (el) => mediaBar(el, options));
  each(".win2k-window:has(> .win2k-titlebar .win2k-help)", "whatsThis", (el) => whatsThis(el, options));
  const clocks: SVGSVGElement[] = [];
  if (root instanceof SVGSVGElement && root.matches("svg.win2k-analog:empty")) clocks.push(root);
  for (const svg of root.querySelectorAll<SVGSVGElement>("svg.win2k-analog:empty")) clocks.push(svg);
  for (const svg of clocks) if (claim(svg, "analogClock", options.signal)) analogClock(svg, options);
  each(".win2k-tzmap:empty", "timeZoneMap", (el) => timeZoneMap(el, options));
}
