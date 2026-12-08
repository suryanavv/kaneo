import { useQuery } from "@tanstack/react-query";
import getProjectPage from "@/fetchers/project-page/get-project-page";
import { projectPageKey } from "./project-page-keys";

export function useProjectPage(pageId: string) {
  return useQuery({
    queryKey: projectPageKey(pageId),
    queryFn: () => getProjectPage(pageId),
    enabled: Boolean(pageId),
    // An open document must not be swapped under the cursor by a background
    // refetch; remote edits arrive through the project socket instead.
    refetchOnWindowFocus: false,
  });
}
