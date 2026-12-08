import { client } from "@kaneo/libs";
import { HttpError } from "@/lib/http-error";

async function deleteProjectSavedView(id: string) {
  const response = await client["project-saved-view"][":id"].$delete({
    param: { id },
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default deleteProjectSavedView;
