import { useMutation, useQueryClient } from "@tanstack/react-query";
import updateProjectPage, {
  type UpdateProjectPageInput,
} from "@/fetchers/project-page/update-project-page";
import {
  projectPageKey,
  projectPagesKey,
} from "@/hooks/queries/project-page/project-page-keys";
import type { ProjectPageSummary } from "@/types/project-page";

export function useUpdateProjectPage(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...input }: UpdateProjectPageInput & { id: string }) =>
      updateProjectPage(id, input),
    onSuccess: (page) => {
      queryClient.setQueryData(projectPageKey(page.id), page);
      // Titles and icons show in the tree; patch it instead of refetching
      // on every autosave.
      queryClient.setQueryData<ProjectPageSummary[]>(
        projectPagesKey(projectId),
        (pages) =>
          pages?.map((current) =>
            current.id === page.id
              ? {
                  ...current,
                  title: page.title,
                  icon: page.icon,
                  version: page.version,
                  updatedAt: page.updatedAt,
                }
              : current,
          ),
      );
    },
  });
}
