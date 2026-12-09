import TaskStartDatePopover from "@/components/task/task-start-date-popover";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { formatDateMedium } from "@/lib/format";
import type Task from "@/types/task";
import { EmptyValue } from "./empty-value";
import { tableCellButtonClass } from "./table-cell-class";

export function StartDateCell({ task }: { task: Task }) {
  return (
    <TaskStartDatePopover task={task}>
      <button
        type="button"
        data-table-cell
        className={tableCellButtonClass}
        {...stopCardEvents}
      >
        {task.startDate ? (
          <span className="truncate">{formatDateMedium(task.startDate)}</span>
        ) : (
          <EmptyValue />
        )}
      </button>
    </TaskStartDatePopover>
  );
}
