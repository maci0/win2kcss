/** Sorting a table by its column headers. */

/**
 * Sorts the rows of a table when a `<button>` in one of its headers is clicked,
 * and turns the order around on the next click. The header carries the order as
 * `aria-sort`. Cells compare by their `data-sort` attribute, or else by their
 * text, with whole numbers by value. Dates and grouped digits (12,345) need the
 * attribute.
 *
 * Fires a cancelable `win2k:sort` on the header first, with `detail.column`, its
 * index, and `detail.descending`. Prevent it to order the rows yourself.
 * @param {HTMLTableElement} table @param {{ signal?: AbortSignal }} [options]
 */
export function sortable(table, { signal } = {}) {
  const { compare } = new Intl.Collator(undefined, { numeric: true, sensitivity: "base" });
  table.tHead?.addEventListener(
    "click",
    (event) => {
      const button = event.target instanceof Element ? event.target.closest("th > button") : null;
      const header = button?.parentElement;
      if (!(header instanceof HTMLTableCellElement)) return;
      const column = header.cellIndex;
      const descending = header.getAttribute("aria-sort") === "ascending";
      for (const other of table.tHead?.querySelectorAll("[aria-sort]") ?? []) other.removeAttribute("aria-sort");
      header.setAttribute("aria-sort", descending ? "descending" : "ascending");
      const detail = { column, descending };
      if (!header.dispatchEvent(new CustomEvent("win2k:sort", { bubbles: true, cancelable: true, detail }))) return;
      const key = (/** @type {HTMLTableRowElement} */ row) => {
        const cell = row.cells[column];
        return cell?.dataset.sort ?? cell?.textContent?.trim() ?? "";
      };
      for (const body of table.tBodies) {
        const rows = [...body.rows].map((row) => ({ row, key: key(row) }));
        rows.sort((a, b) => (descending ? compare(b.key, a.key) : compare(a.key, b.key)));
        body.append(...rows.map(({ row }) => row));
      }
    },
    { signal },
  );
}
