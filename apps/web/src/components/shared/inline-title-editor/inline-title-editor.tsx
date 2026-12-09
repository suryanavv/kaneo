import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { stopCardEvents } from "@/components/task-chips/stop-card-events";
import { useUpdateTaskTitle } from "@/hooks/mutations/task/use-update-task-title";
import { cn } from "@/lib/cn";
import { toast } from "@/lib/toast";
import { useTaskRenameStore } from "@/store/task-rename";
import type Task from "@/types/task";

type InlineTitleEditorProps = {
  task: Task;
  className?: string;
};

/** Edits a task title in place. Enter or blur saves, Escape cancels. */
export function InlineTitleEditor({ task, className }: InlineTitleEditorProps) {
  const { t } = useTranslation();
  const { mutate } = useUpdateTaskTitle();
  const stopRename = useTaskRenameStore((state) => state.stopRename);
  const [value, setValue] = useState(task.title);
  // Escape and Enter unmount the input, which can still fire a blur.
  const doneRef = useRef(false);

  const finish = (save: boolean) => {
    if (doneRef.current) return;
    doneRef.current = true;
    const next = value.trim();
    if (save && next && next !== task.title) {
      mutate(
        { ...task, title: next },
        { onError: () => toast.error(t("tasks:inlineRename.error")) },
      );
    }
    stopRename();
  };

  return (
    <input
      // eslint-disable-next-line jsx-a11y/no-autofocus -- the user just asked to rename
      autoFocus
      value={value}
      onChange={(event) => setValue(event.target.value)}
      onFocus={(event) => event.currentTarget.select()}
      onKeyDown={(event) => {
        // Keep row and card keys (space, enter, shift+enter) out of the edit.
        event.stopPropagation();
        if (event.nativeEvent.isComposing) return;
        if (event.key === "Enter") {
          event.preventDefault();
          finish(true);
        } else if (event.key === "Escape") {
          event.preventDefault();
          finish(false);
        }
      }}
      onBlur={() => finish(true)}
      onDoubleClick={(event) => event.stopPropagation()}
      {...stopCardEvents}
      aria-label={t("tasks:inlineRename.label")}
      className={cn(
        "min-w-0 flex-1 rounded-sm bg-transparent text-foreground outline-none ring-1 ring-ring",
        className,
      )}
    />
  );
}
