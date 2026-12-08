import { useMutation, useQueryClient } from "@tanstack/react-query";
import createProjectPage, {
  type CreateProjectPageInput,
} from "@/fetchers/project-page/create-project-page";
import {
  projectPageKey,
  projectPagesKey,
} from "@/hooks/queries/project-page/project-page-keys";

export function useCreateProjectPage(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateProjectPageInput) =>
      createProjectPage(projectId, input),
    onSuccess: async (page) => {
      queryClient.setQueryData(projectPageKey(page.id), page);
      await queryClient.invalidateQueries({
        queryKey: projectPagesKey(projectId),
      });
    },
  });
}
