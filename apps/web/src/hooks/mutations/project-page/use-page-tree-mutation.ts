import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  projectPageKey,
  projectPagesKey,
} from "@/hooks/queries/project-page/project-page-keys";
import type { ProjectPage } from "@/types/project-page";

/**
 * Shared shape for page actions that change the tree (move, visibility, lock):
 * store the returned page and refresh the tree.
 */
export function usePageTreeMutation<Input>(
  projectId: string,
  mutationFn: (input: Input) => Promise<ProjectPage>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async (page) => {
      queryClient.setQueryData(projectPageKey(page.id), page);
      await queryClient.invalidateQueries({
        queryKey: projectPagesKey(projectId),
      });
    },
  });
}
