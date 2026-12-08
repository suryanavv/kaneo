import { useQuery } from "@tanstack/react-query";
import listProjectPages from "@/fetchers/project-page/list-project-pages";
import { projectPagesKey } from "./project-page-keys";

export function useProjectPages(projectId: string) {
  return useQuery({
    queryKey: projectPagesKey(projectId),
    queryFn: () => listProjectPages(projectId),
    enabled: Boolean(projectId),
  });
}
