import { afterEach, expect, it } from "vite-plus/test";
import { focusFirstCell, moveCellFocus } from "./move-cell-focus";

afterEach(() => {
  document.body.innerHTML = "";
});

function table() {
  document.body.innerHTML = ["one", "two"]
    .map(
      (id) => `<div data-table-row>
        <div data-task-row-id="${id}" tabindex="0"></div>
        <button data-table-cell id="${id}-a"></button>
        <button data-table-cell id="${id}-b"></button>
      </div>`,
    )
    .join("");
  return (id: string) => document.getElementById(id) as HTMLElement;
}

it("moves left and right within a row", () => {
  const cell = table();
  expect(moveCellFocus(cell("one-a"), "ArrowRight")).toBe(true);
  expect(document.activeElement).toBe(cell("one-b"));
  moveCellFocus(cell("one-b"), "ArrowLeft");
  expect(document.activeElement).toBe(cell("one-a"));
});

it("goes back to the row from the first cell", () => {
  const cell = table();
  moveCellFocus(cell("one-a"), "ArrowLeft");
  expect(document.activeElement?.getAttribute("data-task-row-id")).toBe("one");
});

it("keeps the column when moving between rows", () => {
  const cell = table();
  moveCellFocus(cell("one-b"), "ArrowDown");
  expect(document.activeElement).toBe(cell("two-b"));
  moveCellFocus(cell("two-b"), "ArrowUp");
  expect(document.activeElement).toBe(cell("one-b"));
});

it("enters the first cell from the row", () => {
  const cell = table();
  focusFirstCell(document.querySelector("[data-task-row-id='two']") as Element);
  expect(document.activeElement).toBe(cell("two-a"));
});

it("leaves other keys alone", () => {
  const cell = table();
  expect(moveCellFocus(cell("one-a"), "Enter")).toBe(false);
});
