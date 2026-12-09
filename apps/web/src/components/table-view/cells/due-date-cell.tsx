import TaskDueDatePopover from "@/components/task/task-due-date-popover";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { cn } from "@/lib/cn";
import { formatDateMedium } from "@/lib/format";
import { getRelativeDueDate } from "@/lib/relative-due-date";
import type Task from "@/types/task";
import { EmptyValue } from "./empty-value";
import { tableCellButtonClass } from "./table-cell-class";

type DueDateCellProps = { task: Task; isCompleted: boolean };

export function DueDateCell({ task, isCompleted }: DueDateCellProps) {
  const overdue =
    Boolean(task.dueDate) &&
    !isCompleted &&
    getRelativeDueDate(task.dueDate as string).kind === "overdue";

  return (
    <TaskDueDatePopover task={task}>
      <button
        type="button"
        data-table-cell
        className={cn(tableCellButtonClass, overdue && "text-due-overdue")}
        {...stopCardEvents}
      >
        {task.dueDate ? (
          <span className="truncate">{formatDateMedium(task.dueDate)}</span>
        ) : (
          <EmptyValue />
        )}
      </button>
    </TaskDueDatePopover>
  );
}
