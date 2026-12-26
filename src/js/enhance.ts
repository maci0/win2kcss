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

/**
 * Initializes all matching components under `root` by class and role. Re-run on
 * dynamically added containers.
 */
export function enhance(root: ParentNode = document, options: { signal?: AbortSignal } = {}) {
  enhanceCore(root, options);
  const each = (selector: string, run: (el: HTMLElement) => unknown) => {
    for (const el of root.querySelectorAll<HTMLElement>(selector)) run(el);
  };
  each(".win2k-desktop > .win2k-icons", (el) => arrange(el, options));
  each(".win2k-volume[id]", (el) => {
    const button = document.querySelector(`[aria-controls="${CSS.escape(el.id)}"]`);
    if (button instanceof HTMLElement) volume(button, el, options);
  });
  each(".win2k-calendar:empty", (el) => calendar(el, options));
  each(".win2k-datefield", (el) => dateField(el, options));
  each("input.win2k-combo[list]", (el) => combo(el as HTMLInputElement, options));
  each(".win2k-ip", (el) => ipAddress(el, options));
  each(".win2k-file, .win2k-drop", (el) => fileField(el, options));
  each(".win2k-overflow", (el) => overflow(el, options));
  each(".win2k-rebar", (el) => reorderBands(el, options));
  each(".win2k-table[data-reorder]", (el) => reorderColumns(el as HTMLTableElement, options));
  each(".win2k-perms", (el) => permissions(el, options));
  each(".win2k-transfer", (el) => transfer(el, options));
  each(".win2k-expandlist", (el) => expandList(el, options));
  each(".win2k-media", (el) => mediaBar(el, options));
  each(".win2k-window:has(> .win2k-titlebar .win2k-help)", (el) => whatsThis(el, options));
  for (const svg of root.querySelectorAll<SVGSVGElement>("svg.win2k-analog:empty")) {
    analogClock(svg, options);
  }
  each(".win2k-tzmap:empty", (el) => timeZoneMap(el, options));
}
