import {
  getBoardCacheVersion,
  markBoardCacheChanged,
} from "@/lib/board-cache-version";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { invalidateMyWork } from "@/lib/invalidate-my-work";
import updateTaskTitle from "@/fetchers/task/update-task-title";
import type Task from "@/types/task";
import { updateBoardTaskCache } from "@/lib/update-board-task-cache";
import { patchBoardTask } from "@/lib/patch-board-task";
import type { ProjectWithTasks } from "@/types/project";

export function useUpdateTaskTitle() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (task: Task) => updateTaskTitle(task.id, task),
    onMutate: (task: Task) => {
      markBoardCacheChanged(queryClient, task.projectId, task.id);
      const key = ["tasks", task.projectId];
      const board = queryClient.getQueryData<ProjectWithTasks>(key);
      const previousTitle = board
        ? [
            ...board.columns.flatMap((column) => column.tasks),
            ...board.plannedTasks,
            ...board.archivedTasks,
          ].find((boardTask) => boardTask.id === task.id)?.title
        : undefined;
      // Show the new title at once; rows and cards edit it in place.
      if (board && previousTitle !== undefined)
        queryClient.setQueryData<ProjectWithTasks>(
          key,
          patchBoardTask(board, task.id, {
            title: task.title,
            projectId: task.projectId,
          }) ?? board,
        );
      return {
        version: getBoardCacheVersion(queryClient, task.projectId, task.id),
        previousTitle,
      };
    },
    onError: (_error, variables, context) => {
      if (context?.previousTitle === undefined) return;
      updateBoardTaskCache(queryClient, variables.projectId, variables.id, {
        title: context.previousTitle,
      });
    },
    onSuccess: (updated, variables, context) => {
      invalidateMyWork(queryClient);
      queryClient.invalidateQueries({
        queryKey: ["task", variables.id],
      });
      updateBoardTaskCache(
        queryClient,
        variables.projectId,
        variables.id,
        {
          title: updated.title,
        },
        context?.version,
      );
      queryClient.invalidateQueries({
        queryKey: ["notifications"],
      });
      queryClient.invalidateQueries({
        queryKey: ["projects"],
      });
      queryClient.invalidateQueries({
        queryKey: ["activities", variables.id],
      });
    },
  });
}
