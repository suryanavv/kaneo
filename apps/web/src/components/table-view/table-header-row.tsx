import { useTranslation } from "react-i18next";
import { cn } from "@/lib/cn";
import { ColumnResizeHandle } from "./column-resize-handle";
import type { TableColumn } from "./table-columns";

type TableHeaderRowProps = {
  columns: TableColumn[];
  onResize: (columnId: string, width: number) => void;
  /** Matches the rows' subtask toggle column when the group has one. */
  reserveToggleSpace: boolean;
};

export function TableHeaderRow({
  columns,
  onResize,
  reserveToggleSpace,
}: TableHeaderRowProps) {
  const { t } = useTranslation();
  const label = (column: TableColumn) =>
    column.kind === "field"
      ? (column.field?.name ?? "")
      : t(`tasks:table.columns.${column.kind}`);

  return (
    <div className="flex h-8 items-stretch border-b border-border/50 bg-card text-muted-foreground text-xs">
      <div
        className={cn(
          "flex min-w-0 flex-1 items-center",
          reserveToggleSpace ? "pl-[42px]" : "pl-3.5",
        )}
      >
        {t("tasks:table.columns.title")}
      </div>
      {columns.map((column) => (
        <div
          key={column.id}
          className="relative flex shrink-0 items-center border-l border-border/50 px-2"
          style={{ width: column.width }}
        >
          <span className="truncate">{label(column)}</span>
          <ColumnResizeHandle
            label={label(column)}
            width={column.width}
            onResize={(width) => onResize(column.id, width)}
          />
        </div>
      ))}
    </div>
  );
}
