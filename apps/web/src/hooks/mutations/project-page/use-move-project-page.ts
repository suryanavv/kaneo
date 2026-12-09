import { useMutation, useQueryClient } from "@tanstack/react-query";
import moveProjectPage from "@/fetchers/project-page/move-project-page";
import { projectPagesKey } from "@/hooks/queries/project-page/project-page-keys";
import type { ProjectPageSummary } from "@/types/project-page";
import { placePage } from "./place-page";

type MoveInput = { id: string; parentId: string | null; position: number };

/** Moves a page, showing the new order before the server confirms it. */
export function useMoveProjectPage(projectId: string) {
  const queryClient = useQueryClient();
  const key = projectPagesKey(projectId);
  return useMutation({
    mutationFn: (input: MoveInput) => moveProjectPage(input.id, input),
    onMutate: async (input) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ProjectPageSummary[]>(key);
      if (previous)
        queryClient.setQueryData(
          key,
          placePage(previous, input.id, input.parentId, input.position),
        );
      return { previous };
    },
    onError: (_error, _input, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: key }),
  });
}
