import { useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import useCreateTask from "@/hooks/mutations/task/use-create-task";
import { updateBoardTaskCache } from "@/lib/update-board-task-cache";
import type Task from "@/types/task";
import { buildInlineTaskPayload } from "./build-inline-task-payload";

/** Creates a task from a title alone and shows it on the board right away. */
export function useInlineTaskCreate(projectId: string, status: string) {
  const queryClient = useQueryClient();
  const { mutateAsync } = useCreateTask();

  return useCallback(
    async (title: string) => {
      const payload = buildInlineTaskPayload(projectId, status, title);
      if (!payload) return;
      const task = await mutateAsync(payload);
      updateBoardTaskCache(queryClient, projectId, task.id, {
        ...(task as Partial<Task>),
        labels: [],
        externalLinks: [],
      });
    },
    [mutateAsync, projectId, queryClient, status],
  );
}
