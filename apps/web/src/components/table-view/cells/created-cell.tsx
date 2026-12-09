import { formatDateMedium } from "@/lib/format";
import type Task from "@/types/task";

export function CreatedCell({ task }: { task: Task }) {
  return (
    <span className="flex min-w-0 items-center px-2 text-[13px] text-muted-foreground">
      <span className="truncate">
        {task.createdAt ? formatDateMedium(task.createdAt) : ""}
      </span>
    </span>
  );
}
