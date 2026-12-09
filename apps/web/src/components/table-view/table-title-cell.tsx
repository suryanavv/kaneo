import { EditableTaskTitle } from "@/components/shared/inline-title-editor/editable-task-title";
import { useUserPreferencesStore } from "@/store/user-preferences";
import type Task from "@/types/task";

type TableTitleCellProps = { task: Task; projectSlug: string };

export function TableTitleCell({ task, projectSlug }: TableTitleCellProps) {
  const showTaskNumbers = useUserPreferencesStore(
    (state) => state.showTaskNumbers,
  );
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 pr-2">
      {showTaskNumbers && (
        <span className="w-13 shrink-0 truncate font-mono text-muted-foreground text-xs">
          {projectSlug}-{task.number}
        </span>
      )}
      <EditableTaskTitle
        task={task}
        className="truncate text-foreground text-sm"
        editorClassName="px-1 text-sm"
      />
    </div>
  );
}
