import { AssigneeAvatar } from "@/components/task/properties/assignee-avatar";
import TaskAssigneePopover from "@/components/task/task-assignee-popover";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import type Task from "@/types/task";
import { EmptyValue } from "./empty-value";
import { tableCellButtonClass } from "./table-cell-class";

type AssigneeCellProps = {
  task: Task;
  workspaceId: string;
  name: string | null | undefined;
  image: string | null | undefined;
};

export function AssigneeCell({
  task,
  workspaceId,
  name,
  image,
}: AssigneeCellProps) {
  return (
    <TaskAssigneePopover task={task} workspaceId={workspaceId}>
      <button
        type="button"
        data-table-cell
        className={tableCellButtonClass}
        {...stopCardEvents}
      >
        {task.userId ? (
          <>
            <AssigneeAvatar name={name} image={image} assigned />
            <span className="truncate">{name}</span>
          </>
        ) : (
          <EmptyValue />
        )}
      </button>
    </TaskAssigneePopover>
  );
}
