import TaskPriorityPopover from "@/components/task/task-priority-popover";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { getPriorityLabel } from "@/lib/i18n/domain";
import { getPriorityIcon } from "@/lib/priority";
import type Task from "@/types/task";
import { EmptyValue } from "./empty-value";
import { tableCellButtonClass } from "./table-cell-class";

export function PriorityCell({ task }: { task: Task }) {
  const priority = task.priority ?? "no-priority";
  const hasPriority = priority !== "no-priority";

  return (
    <TaskPriorityPopover task={task}>
      <button
        type="button"
        data-table-cell
        className={tableCellButtonClass}
        {...stopCardEvents}
      >
        {hasPriority ? (
          <>
            <span className="shrink-0 [&_svg]:size-3.5">
              {getPriorityIcon(priority)}
            </span>
            <span className="truncate">{getPriorityLabel(priority)}</span>
          </>
        ) : (
          <EmptyValue />
        )}
      </button>
    </TaskPriorityPopover>
  );
}
