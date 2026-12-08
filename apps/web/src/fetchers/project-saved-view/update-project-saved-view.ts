import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type UpdateSavedViewInput = InferRequestType<
  (typeof client)["project-saved-view"][":id"]["$put"]
>["json"];

async function updateProjectSavedView(id: string, json: UpdateSavedViewInput) {
  const response = await client["project-saved-view"][":id"].$put({
    param: { id },
    json,
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default updateProjectSavedView;
