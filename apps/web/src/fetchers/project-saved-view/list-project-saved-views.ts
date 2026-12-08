import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function listProjectSavedViews(projectId: string) {
  const response = await client["project-saved-view"].project[
    ":projectId"
  ].$get({ param: { projectId } });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default listProjectSavedViews;
