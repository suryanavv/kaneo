import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type CreateSavedViewInput = InferRequestType<
  (typeof client)["project-saved-view"]["project"][":projectId"]["$post"]
>["json"];

async function createProjectSavedView(
  projectId: string,
  json: CreateSavedViewInput,
) {
  const response = await client["project-saved-view"].project[
    ":projectId"
  ].$post({ param: { projectId }, json });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default createProjectSavedView;
