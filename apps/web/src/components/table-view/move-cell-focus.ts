const CELL = "[data-table-cell]";
const ROW = "[data-table-row]";

/**
 * Moves focus between table cells like a spreadsheet. Returns whether the key
 * was handled. Left from the first cell goes back to the row itself.
 */
export function moveCellFocus(from: Element, key: string): boolean {
  const cell = from.closest(CELL);
  const row = from.closest(ROW);
  if (!cell || !row) return false;
  const cells = [...row.querySelectorAll<HTMLElement>(CELL)];
  const index = cells.indexOf(cell as HTMLElement);

  if (key === "ArrowRight") {
    cells[index + 1]?.focus();
    return true;
  }
  if (key === "ArrowLeft") {
    if (index > 0) cells[index - 1].focus();
    else row.querySelector<HTMLElement>("[data-task-row-id]")?.focus();
    return true;
  }
  if (key === "ArrowUp" || key === "ArrowDown") {
    const rows = [...document.querySelectorAll(ROW)];
    const next = rows[rows.indexOf(row) + (key === "ArrowUp" ? -1 : 1)];
    const target = next?.querySelectorAll<HTMLElement>(CELL)[index];
    target?.focus();
    return true;
  }
  return false;
}

/** Enters a row's cells from the row itself. */
export function focusFirstCell(row: Element) {
  row.closest(ROW)?.querySelector<HTMLElement>(CELL)?.focus();
}
