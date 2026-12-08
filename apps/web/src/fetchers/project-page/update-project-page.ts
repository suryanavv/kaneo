import { client } from "@kaneo/libs";
import type { InferRequestType } from "hono/client";
import { HttpError } from "@/lib/http-error";

export type UpdateProjectPageInput = InferRequestType<
  (typeof client)["project-page"][":id"]["$put"]
>["json"];

async function updateProjectPage(id: string, json: UpdateProjectPageInput) {
  const response = await client["project-page"][":id"].$put({
    param: { id },
    json,
  });
  if (!response.ok) throw await HttpError.fromResponse(response);
  return response.json();
}

export default updateProjectPage;
