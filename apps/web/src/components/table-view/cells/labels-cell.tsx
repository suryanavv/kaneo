import { useTranslation } from "react-i18next";
import TaskLabelsPopover from "@/components/task/task-labels-popover";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { taskChipClass } from "@/components/task-chips/task-chip-class";
import { cn } from "@/lib/cn";
import { resolveLabelColor } from "@/lib/label-color";
import type Task from "@/types/task";
import { EmptyValue } from "./empty-value";
import { tableCellButtonClass } from "./table-cell-class";

type LabelsCellProps = { task: Task; workspaceId: string };

export function LabelsCell({ task, workspaceId }: LabelsCellProps) {
  const { t } = useTranslation();
  const labels = task.labels ?? [];

  return (
    <TaskLabelsPopover task={task} workspaceId={workspaceId}>
      <button
        type="button"
        data-table-cell
        aria-label={t("tasks:popover.labels.editLabels")}
        title={labels.map((label) => label.name).join(", ")}
        className={cn(tableCellButtonClass, "gap-1 overflow-hidden")}
        {...stopCardEvents}
      >
        {labels.length === 0 ? (
          <EmptyValue />
        ) : (
          labels.map((label) => (
            <span
              key={label.id}
              className={cn(taskChipClass, "max-w-32 shrink-0 gap-1.5")}
            >
              <span
                aria-hidden="true"
                className="size-1.5 shrink-0 rounded-full"
                style={{ backgroundColor: resolveLabelColor(label.color) }}
              />
              <span className="truncate">{label.name}</span>
            </span>
          ))
        )}
      </button>
    </TaskLabelsPopover>
  );
}
