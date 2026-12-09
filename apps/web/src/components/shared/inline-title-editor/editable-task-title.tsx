import { useWorkspacePermission } from "@/hooks/use-workspace-permission";
import { useTaskRenameStore } from "@/store/task-rename";
import type Task from "@/types/task";
import { InlineTitleEditor } from "./inline-title-editor";

type EditableTaskTitleProps = {
  task: Task;
  className?: string;
  editorClassName?: string;
};

/** A task title that turns into an input on double-click or Shift+R. */
export function EditableTaskTitle({
  task,
  className,
  editorClassName,
}: EditableTaskTitleProps) {
  const isRenaming = useTaskRenameStore(
    (state) => state.renamingTaskId === task.id,
  );
  const startRename = useTaskRenameStore((state) => state.startRename);
  const { canUpdateTasks } = useWorkspacePermission();
  const canEdit = canUpdateTasks();

  if (isRenaming && canEdit)
    return <InlineTitleEditor task={task} className={editorClassName} />;

  return (
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions -- Shift+R and the context menu rename from the keyboard
    <span
      className={className}
      onDoubleClick={
        canEdit
          ? (event) => {
              event.stopPropagation();
              startRename(task.id);
            }
          : undefined
      }
    >
      {task.title}
    </span>
  );
}
