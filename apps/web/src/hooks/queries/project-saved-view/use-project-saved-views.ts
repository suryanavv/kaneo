import { useQuery } from "@tanstack/react-query";
import listProjectSavedViews from "@/fetchers/project-saved-view/list-project-saved-views";
import { projectSavedViewsKey } from "./project-saved-views-key";

export function useProjectSavedViews(projectId: string) {
  return useQuery({
    queryKey: projectSavedViewsKey(projectId),
    queryFn: () => listProjectSavedViews(projectId),
    enabled: Boolean(projectId),
  });
}
