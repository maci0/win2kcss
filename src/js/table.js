/** Sorting a table by its column headers. */

/**
 * Sorts table rows on header `<button>` clicks (toggling `aria-sort`). Compares
 * `data-sort` if present, else cell text (whole numbers numerically; dates and
 * grouped digits like 12,345 need `data-sort`). Each `<tbody>` sorts on its own,
 * below its `<th scope="rowgroup">` row.
 *
 * Fires cancelable `win2k:sort` on the header (`detail.column`, `detail.descending`);
 * prevent it for custom sorting.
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
        const rows = [...body.rows]
          .filter((row) => !row.querySelector('th[scope="rowgroup"]'))
          .map((row) => ({ row, key: key(row) }));
        rows.sort((a, b) => (descending ? compare(b.key, a.key) : compare(a.key, b.key)));
        body.append(...rows.map(({ row }) => row));
      }
    },
    { signal },
  );
}
