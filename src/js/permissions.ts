/** Security-tab permission matrix with mutually exclusive Allow / Deny boxes. */
import { closest, emit } from "./dom.js";

/**
 * Runs a `.win2k-perms` table: checking Allow clears Deny in the same row and
 * vice versa (disabled inherited boxes stay locked). Emits bubbling `win2k:change`
 * with `{ row, permission, allow, deny }`.
 */
export function permissions(table: HTMLElement, { signal }: { signal?: AbortSignal } = {}) {
  if (signal?.aborted) return;
  table.addEventListener(
    "change",
    (event) => {
      const input = event.target;
      if (!(input instanceof HTMLInputElement) || input.type !== "checkbox") return;
      const row = closest(event, "tr");
      if (!(row instanceof HTMLTableRowElement)) return;
      const boxes = [...row.querySelectorAll('input[type="checkbox"]')] as HTMLInputElement[];
      if (input.checked) {
        for (const other of boxes) {
          if (other !== input && !other.disabled) other.checked = false;
        }
      }
      const [allowBox, denyBox] = boxes;
      emit(table, "change", {
        row,
        permission: row.cells[0]?.textContent?.trim() ?? "",
        allow: Boolean(allowBox?.checked),
        deny: Boolean(denyBox?.checked),
      });
    },
    { signal },
  );
}
