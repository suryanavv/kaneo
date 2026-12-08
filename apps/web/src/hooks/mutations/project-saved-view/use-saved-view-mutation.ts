import { useMutation, useQueryClient } from "@tanstack/react-query";
import { projectSavedViewsKey } from "@/hooks/queries/project-saved-view/project-saved-views-key";

/** Run a saved-view change, then refresh the project's view list. */
export function useSavedViewMutation<Input, Result>(
  projectId: string,
  mutationFn: (input: Input) => Promise<Result>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: projectSavedViewsKey(projectId),
      }),
  });
}
