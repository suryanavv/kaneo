import TaskStatusPopover from "@/components/task/task-status-popover";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { useCachedProject } from "@/hooks/queries/task/use-cached-project";
import { getColumnIcon } from "@/lib/column";
import type Task from "@/types/task";
import { tableCellButtonClass } from "./table-cell-class";

export function StatusCell({ task }: { task: Task }) {
  const column = useCachedProject((project) =>
    project.columns.find((candidate) => candidate.id === task.status),
  );

  return (
    <TaskStatusPopover task={task}>
      <button
        type="button"
        data-table-cell
        className={tableCellButtonClass}
        {...stopCardEvents}
      >
        {column && (
          <span className="shrink-0 [&_svg]:size-3.5">
            {getColumnIcon(column.id, column.isFinal, column.icon)}
          </span>
        )}
        <span className="truncate">{column?.name ?? task.status}</span>
      </button>
    </TaskStatusPopover>
  );
}
