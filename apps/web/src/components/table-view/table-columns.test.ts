import { expect, it } from "vite-plus/test";
import type { CustomFieldDefinition } from "@/components/project/custom-fields/types";
import {
  buildTableColumns,
  MAX_COLUMN_WIDTH,
  parseColumnWidths,
  tableMinWidth,
} from "./table-columns";

const shown = {
  showPriority: true,
  showAssignees: true,
  showLabels: true,
  showDueDates: true,
  hiddenCardFieldIds: [],
};
const field = (id: string, position: number) =>
  ({ id, position, name: id, type: "text" }) as CustomFieldDefinition;

it("lists built-in properties, then custom fields by position, then created", () => {
  const columns = buildTableColumns(shown, [field("b", 2), field("a", 1)], {});
  expect(columns.map((column) => column.id)).toEqual([
    "status",
    "priority",
    "assignee",
    "labels",
    "startDate",
    "dueDate",
    "field:a",
    "field:b",
    "created",
  ]);
});

it("follows the display toggles and hidden custom fields", () => {
  const columns = buildTableColumns(
    {
      showPriority: false,
      showAssignees: true,
      showLabels: false,
      showDueDates: false,
      hiddenCardFieldIds: ["a"],
    },
    [field("a", 1)],
    {},
  );
  expect(columns.map((column) => column.id)).toEqual([
    "status",
    "assignee",
    "startDate",
    "created",
  ]);
});

it("uses stored widths within bounds", () => {
  const columns = buildTableColumns(shown, [], { status: 9999 });
  expect(columns[0].width).toBe(MAX_COLUMN_WIDTH);
  expect(tableMinWidth(columns)).toBeGreaterThan(MAX_COLUMN_WIDTH);
});

it("ignores stored widths that aren't numbers", () => {
  expect(parseColumnWidths({ status: 200, labels: "wide" })).toEqual({
    status: 200,
  });
  expect(parseColumnWidths(["status"])).toEqual({});
});
