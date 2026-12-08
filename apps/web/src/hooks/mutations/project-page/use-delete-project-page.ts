import { useMutation, useQueryClient } from "@tanstack/react-query";
import deleteProjectPage from "@/fetchers/project-page/delete-project-page";
import { projectPagesKey } from "@/hooks/queries/project-page/project-page-keys";

export function useDeleteProjectPage(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteProjectPage(id),
    onSuccess: async (page) => {
      queryClient.removeQueries({ queryKey: ["project-page", page.id] });
      await queryClient.invalidateQueries({
        queryKey: projectPagesKey(projectId),
      });
    },
  });
}
