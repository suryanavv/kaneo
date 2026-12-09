import type { CustomFieldDefinition } from "@/components/project/custom-fields/types";

export type TableColumnKind =
  | "status"
  | "priority"
  | "assignee"
  | "labels"
  | "startDate"
  | "dueDate"
  | "field"
  | "created";

export type TableColumn = {
  id: string;
  kind: TableColumnKind;
  width: number;
  field?: CustomFieldDefinition;
};

export type TableColumnWidths = Record<string, number>;

export const TITLE_MIN_WIDTH = 280;
export const MIN_COLUMN_WIDTH = 80;
export const MAX_COLUMN_WIDTH = 480;

const DEFAULT_WIDTHS: Record<TableColumnKind, number> = {
  status: 140,
  priority: 120,
  assignee: 160,
  labels: 180,
  startDate: 120,
  dueDate: 120,
  field: 150,
  created: 120,
};

type Visibility = {
  showPriority: boolean;
  showAssignees: boolean;
  showLabels: boolean;
  showDueDates: boolean;
  hiddenCardFieldIds: string[];
};

/**
 * The table's property columns, in order. The card display toggles decide
 * which built-in properties and custom fields appear, so the table and the
 * other layouts stay in step.
 */
export function buildTableColumns(
  visibility: Visibility,
  fields: CustomFieldDefinition[],
  widths: TableColumnWidths,
): TableColumn[] {
  const kinds: TableColumnKind[] = [
    "status",
    ...(visibility.showPriority ? (["priority"] as const) : []),
    ...(visibility.showAssignees ? (["assignee"] as const) : []),
    ...(visibility.showLabels ? (["labels"] as const) : []),
    "startDate",
    ...(visibility.showDueDates ? (["dueDate"] as const) : []),
  ];
  const width = (id: string, kind: TableColumnKind) =>
    clampWidth(widths[id] ?? DEFAULT_WIDTHS[kind]);

  return [
    ...kinds.map((kind) => ({ id: kind, kind, width: width(kind, kind) })),
    ...[...fields]
      .filter((field) => !visibility.hiddenCardFieldIds.includes(field.id))
      .sort((a, b) => a.position - b.position)
      .map((field) => ({
        id: `field:${field.id}`,
        kind: "field" as const,
        width: width(`field:${field.id}`, "field"),
        field,
      })),
    { id: "created", kind: "created", width: width("created", "created") },
  ];
}

export function clampWidth(width: number) {
  if (!Number.isFinite(width)) return MIN_COLUMN_WIDTH;
  return Math.round(
    Math.min(MAX_COLUMN_WIDTH, Math.max(MIN_COLUMN_WIDTH, width)),
  );
}

/** Reads stored widths, dropping anything that isn't a column width. */
export function parseColumnWidths(raw: unknown): TableColumnWidths {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return Object.fromEntries(
    Object.entries(raw)
      .filter(
        (entry): entry is [string, number] =>
          typeof entry[1] === "number" && Number.isFinite(entry[1]),
      )
      .map(([id, width]) => [id, clampWidth(width)]),
  );
}

export function tableMinWidth(columns: TableColumn[]) {
  return columns.reduce((sum, column) => sum + column.width, TITLE_MIN_WIDTH);
}
